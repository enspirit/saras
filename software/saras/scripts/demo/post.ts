// The post of a demo: delivers its conversations (./demos.ts) to the mailbox of sample
// emails, as mail servers would have, and takes the sample emails away first for a demo that keeps none. What they wrote arrives in the inbox, what the mailbox sent
// is in its Sent folder, each email dated and naming the ones before it. It speaks to the mailbox
// as a mail client does, over IMAP; saras then fetches it as it fetches any mailbox.
import { ImapFlow } from 'imapflow';
import MailComposer from 'nodemailer/lib/mail-composer/index.js';
import { US } from './conversation.ts';
import type { Conversation, Party, Turn } from './conversation.ts';

/** An email as the mailbox is given it. */
interface Delivered {
  raw: Buffer;
  ours: boolean;
  date: Date;
}

const HOUR = 3_600_000;
const slug = (text: string): string => text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').slice(0, 40);
const domainOf = ({ address }: Party): string => address.split('@')[1] ?? '';

/** The Message-ID of each email of a conversation, in order. */
const idsOf = ({ subject, emails }: Conversation): string[] => emails.map((turn, place) => `<demo-${slug(subject)}-${place + 1}@${domainOf(turn.from)}>`);

/** Who an email goes to when it does not say: from them to us, from us to whoever of them wrote last before, or to the first of them to write. */
function toOf({ emails }: Conversation, place: number): Party[] {
  const turn = emails[place]!;
  if (turn.to) return turn.to;
  if (turn.from !== US) return [US];
  const them = (turns: Turn[]): Party | undefined => turns.filter((t) => t.from !== US).at(-1)?.from;
  return [them(emails.slice(0, place)) ?? emails.find((t) => t.from !== US)!.from];
}

/** The text of an email, with the one before it quoted under it where it quotes, as a mail client writes it. */
function textOf({ emails, french }: Conversation, place: number, now: number, as: string): string {
  const [turn, before] = [emails[place]!, emails[place - 1]];
  if (!turn.quotes || !before) return turn.text;
  const who = before.from === US ? as : before.from.name;
  const when = new Date(now - before.hoursAgo * HOUR).toLocaleString(french ? 'fr-BE' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });
  const says = french ? `Le ${when}, ${who} a écrit :` : `On ${when}, ${who} wrote:`;
  return `${turn.text}\n\n${says}\n${before.text.split('\n').map((line) => `> ${line}`).join('\n')}`;
}

/** When the conversations are delivered, which their emails are dated from, and the name the mailbox writes under. */
interface Posted {
  now: number;
  as: string;
}

/** One email of a conversation as mail carries it: its subject answers the first, and it names the ones before it. */
async function delivered(conversation: Conversation, place: number, { now, as }: Posted): Promise<Delivered> {
  const [turn, ids] = [conversation.emails[place]!, idsOf(conversation)];
  const date = new Date(now - turn.hoursAgo * HOUR);
  const named = (party: Party): Party => (party === US ? { ...US, name: as } : party);
  const raw = await new MailComposer({
    from: named(turn.from), to: toOf(conversation, place).map(named), cc: turn.cc?.map(named), date,
    subject: place ? `Re: ${conversation.subject}` : conversation.subject,
    messageId: ids[place], inReplyTo: ids[place - 1], references: ids.slice(0, place),
    text: textOf(conversation, place, now, as), html: turn.html, headers: turn.headers,
    attachments: turn.pdf ? [{ filename: turn.pdf, contentType: 'application/pdf', content: '%PDF-1.4\n%demo\n' }] : [],
  }).compile().build();
  return { raw, ours: turn.from === US, date };
}

/** Where the mailbox is reached, and as whom. */
export interface Door {
  host: string;
  port: number;
  user: string;
  password: string;
}

/** A connection to the mailbox, as a mail client opens one. */
async function opened({ host, port, user, password }: Door): Promise<ImapFlow> {
  const client = new ImapFlow({ host, port, secure: false, auth: { user, pass: password }, logger: false });
  await client.connect();
  return client;
}

/** Takes away every email the inbox of the mailbox holds. */
export async function empty(door: Door): Promise<void> {
  const client = await opened(door);
  try {
    const inbox = await client.getMailboxLock('INBOX');
    try {
      await client.messageDelete('1:*');
    } finally {
      inbox.release();
    }
  } finally {
    await client.logout();
  }
}

/** Delivers the conversations to the mailbox, and says how many emails that was: theirs in its inbox, ours in the folder it keeps what it sent in. */
export async function deliver(conversations: Conversation[], door: Door, { now = Date.now(), as = US.name }: Partial<Posted> = {}): Promise<number> {
  const mail = (await Promise.all(conversations.map((c) => Promise.all(c.emails.map((_, place) => delivered(c, place, { now, as })))))).flat();
  const client = await opened(door);
  try {
    const sent = (await client.list()).find((box) => box.specialUse === '\\Sent')?.path ?? 'Sent';
    for (const { raw, ours, date } of mail.sort((a, b) => a.date.getTime() - b.date.getTime())) await client.append(ours ? sent : 'INBOX', raw, ['\\Seen'], date);
  } finally {
    await client.logout();
  }
  return mail.length;
}
