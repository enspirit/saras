// node backgrounds/base.ts — arrives at the Background "test/base" on a saras server that
// holds nothing, through its front door, as people would in the interface. The state is then
// flushed as the seed software/storage/data/test/base: `emb run storage:test.rebuild`.
//
// Two organisations, so that what is one's can be asked for by the other:
//
//   Atelier Nord   ada (administrator), ines (administrator), milo (member)
//                  the mailbox of the stack, shared, its inbox fetched; two more attributes,
//                  a topic that ada gave six emails and a member; one more prompt; three
//                  boards; an invitation pending; a link to a new password for milo; every
//                  thread where a member put it, or still to sort: nothing moves on its own
//   Bureau Sud     otto, its only member and administrator; one board
//
// Everybody has the same password, which specification/world.yml tells: nothing here opens anything real.
const api = process.env.SARAS_API;
if (!api) throw new Error('SARAS_API is not set');

const PASSWORD = 'a-password-for-the-tests';

type Told = Record<string, any>;
type Call = (method: string, path: string, body?: unknown) => Promise<Told>;

/** Calls the front door as one person, keeping the cookie a sign-up or a sign-in gives. */
function person(): Call {
  let cookie = '';
  return async (method, path, body) => {
    const answer = await fetch(`${api}/api${path}`, { method, headers: { 'content-type': 'application/json', cookie }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) });
    cookie = answer.headers.getSetCookie()[0]?.split(';')[0] ?? cookie;
    const told = await answer.json().catch(() => ({}));
    if (!answer.ok) throw new Error(`${method} ${path}: ${answer.status} ${JSON.stringify(told)}`);
    return told as Told;
  };
}

/** Invited by an administrator, somebody joins and says their name. */
async function joins(admin: Call, email: string, role: 'admin' | 'user', name: string): Promise<Call> {
  const invitation = await admin('POST', '/invitations', { email, role });
  const theirs = person();
  await theirs('POST', '/invitations/accept', { token: String(invitation.link).split('#/invitation/')[1], password: PASSWORD });
  await theirs('PUT', '/settings', { name });
  return theirs;
}

async function attributes(ada: Call): Promise<string> {
  const topic = await ada('POST', '/attributes', { name: 'Topic', kind: 'choice', values: [{ label: 'Billing', color: 'orange' }, { label: 'Sales', color: 'blue' }] });
  await ada('POST', '/attributes', { name: 'Who', kind: 'member' });
  return String(topic.key);
}

/** The mailbox of the stack (world/mailbox), as the server reaches it: shared, its inbox watched and fetched. */
async function mailbox(ada: Call): Promise<number> {
  const servers = { username: 'testuser', password: 'testpass', imapHost: '127.0.0.1', imapPort: 1143, imapSecure: false, smtpHost: '127.0.0.1', smtpPort: 1025, smtpSecure: false };
  const connected = await ada('POST', '/mailboxes/imap', { email: 'me@corp.example', displayName: 'Atelier Nord', shared: true, ...servers });
  await ada('PUT', `/mailboxes/${connected.id}/folder`, { folder: 'INBOX', days: 14, unreadOnly: false });
  await ada('POST', `/mailboxes/${connected.id}/fetch`);
  return connected.id;
}

async function boards(ada: Call, milo: Call, topic: string, mailboxId: number): Promise<void> {
  await ada('POST', '/boards', { name: 'Billing', shared: true, mode: 'list', filter: { attributes: { [topic]: ['1'] } } });
  await ada('POST', '/boards', { name: 'Our mailbox', shared: false, mode: 'list', filter: { mailbox: [mailboxId] } });
  await milo('POST', '/boards', { name: 'To follow', shared: false, mode: 'list', filter: { attributes: { status: ['sort', 'ours'] } } });
}

interface Fetched {
  id: number;
  subject: string;
  fromAddr: string;
}

/** The emails that speak of one of these, by what their subject says. */
const about = (emails: Fetched[], ...words: string[]): Fetched[] => emails.filter((email) => words.some((word) => email.subject.toLowerCase().includes(word)));
const ids = (emails: Fetched[]): number[] => emails.map((email) => email.id);

/** Everything fetched is to sort, the most recent first: the list a member starts from. */
async function fetched(ada: Call): Promise<Fetched[]> {
  const { emails } = await ada('GET', '/emails?box=sort');
  if (emails.length < 20) throw new Error(`the mailbox gave ${emails.length} emails, where twenty are sorted`);
  return emails as Fetched[];
}

/** Ada says the topic of six emails: the two values of the attribute, by hand. */
async function topics(ada: Call, emails: Fetched[], topic: string): Promise<void> {
  await ada('POST', `/emails/selection/attributes/${topic}`, { selection: { ids: ids(about(emails, 'invoice', 'facture')) }, value: '1' });
  await ada('POST', `/emails/selection/attributes/${topic}`, { selection: { ids: ids(about(emails, 'quote', 'devis', 'pricing')) }, value: '2' });
}

/** What nobody wrote to be answered, which ada solves in one go, and three emails she means to answer. */
async function sorted(ada: Call, emails: Fetched[]): Promise<void> {
  const automated = about(emails, 'winter sale', 'maintenance', 'les actus', 'absent', 'your ticket', 'ten things');
  await ada('POST', '/emails/selection/status', { selection: { ids: ids(automated) }, status: 'closed' });
  const toReply = about(emails, 'panne du tableau', 'merci pour hier', 'report de notre');
  await ada('POST', '/emails/selection/status', { selection: { ids: ids(toReply) }, status: 'ours' });
}

/** Four more are handled one by one, so that every box holds something: archived, solved, and two put in our camp, the one replied to and said so, the other with a reply kept as a draft, which moves nothing. */
async function handled(ada: Call, milo: Call, emails: Fetched[]): Promise<void> {
  const the = (words: string): Fetched => about(emails, words)[0]!;
  const [replied, drafted] = [the('the export shows'), the('devis pour')];
  await milo('POST', `/emails/${the('signed quote').id}/status`, { status: 'dropped' });
  await ada('POST', `/emails/${the('invoice 2026-118').id}/status`, { status: 'closed' });
  // Each is put in our camp, where it is worked on, before it is replied to.
  await ada('POST', '/emails/selection/status', { selection: { ids: ids([replied, drafted]) }, status: 'ours' });
  await ada('POST', `/emails/${replied.id}/send`, { html: '<p>Thank you, we will come back to you this week.</p>', to: [replied.fromAddr], cc: [], markAs: 'waiting' });
  await milo('POST', `/emails/${drafted.id}/save-as-draft`, { html: '<p>A reply still to finish.</p>', to: [drafted.fromAddr], cc: [] });
}

async function atelierNord(): Promise<void> {
  const ada = person();
  await ada('POST', '/auth/signup', { email: 'ada@atelier.example', password: PASSWORD, organization: 'Atelier Nord' });
  await ada('POST', '/organization/furnishing', { workflow: 'camps', attributes: ['priority'] });
  await ada('PUT', '/settings', { name: 'Ada Admin', signature: 'Kind regards,\nAda' });
  await joins(ada, 'ines@atelier.example', 'admin', 'Ines Admin');
  const milo = await joins(ada, 'milo@atelier.example', 'user', 'Milo Member');
  const topic = await attributes(ada);
  await ada('POST', '/prompts', { name: 'Quote', description: 'When somebody asks for a price', systemPrompt: 'Answer with our price list and offer a call.', affinity: { [topic]: ['2'] } });
  const mailboxId = await mailbox(ada);
  await boards(ada, milo, topic, mailboxId);
  const emails = await fetched(ada);
  await topics(ada, emails, topic);
  await sorted(ada, emails);
  await handled(ada, milo, emails);
  // Pending, each with a token only the server knows: the seed's hook gives them the ones the suite knows.
  await ada('POST', '/invitations', { email: 'nora@atelier.example', role: 'user' });
  const { members } = { members: (await ada('GET', '/members')) as unknown as { id: number; email: string }[] };
  await ada('POST', `/members/${members.find((member) => member.email === 'milo@atelier.example')!.id}/password-reset`);
}

async function bureauSud(): Promise<void> {
  const otto = person();
  await otto('POST', '/auth/signup', { email: 'otto@bureau.example', password: PASSWORD, organization: 'Bureau Sud' });
  await otto('POST', '/organization/furnishing', { workflow: 'camps', attributes: ['priority'] });
  await otto('PUT', '/settings', { name: 'Otto Outsider' });
  await otto('POST', '/boards', { name: 'Everything', shared: true, mode: 'list', filter: {} });
}

await atelierNord();
await bureauSud();
console.log(`The Background test/base is arrived at on ${api}.`);
