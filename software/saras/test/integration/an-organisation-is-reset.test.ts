// An organisation that is reset is as one that starts, with its mailboxes and its mail (decision 0141): what it set up goes, a
// conversation is to sort again, answered or not, and the rules of the furnishing applied next sort it. What the operation answers
// and refuses is said by the operations suite.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient, installTemplates, join, sendAndLeave, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

interface Line { emailId: number; subject: string; status: string; unread: number }

const PASSWORD = 'un-bon-mot-de-passe';
const threads = async (me: ApiClient): Promise<Line[]> => (await me('GET', '/threads?box=all')).body.threads;
const named = async (me: ApiClient, subject: RegExp): Promise<Line> => (await threads(me)).find((thread) => subject.test(thread.subject))!;
const counts = async (me: ApiClient): Promise<number[]> =>
  Promise.all(['/attributes', '/sorting-lines', '/boards', '/prompts'].map(async (path) => ((await me('GET', path)).body as unknown[]).length));

/** An organisation furnished, with a mailbox fetched, a line that archived what Claire started, and an answer of ours that waits. */
async function setUp(me: ApiClient, stack: Stack): Promise<number> {
  assert.equal((await signUp(me, 'bob@corp.example', 'Corp')).status, 201);
  await installTemplates(me);
  await me('POST', '/organization/furnishing', { workflow: 'desk', attributes: ['priority', 'who'], split: 'who' });
  const mailbox = await connectInbox(me, stack.imapAccount);
  await me('POST', '/sorting-lines', { pattern: 'claire@client.example', mailbox, gives: { status: 'dropped' } });
  assert.equal((await named(me, /^Demande de devis/)).status, 'dropped', 'a line archived what Claire started');
  const meeting = await named(me, /^Report de/);
  assert.equal((await sendAndLeave(me, meeting.emailId, { html: '<p>Jeudi me convient.</p>', to: ['sophie@client.example'] })).status, 200);
  await me('POST', `/emails/${meeting.emailId}/status`, { status: 'waiting' });
  return mailbox;
}

test('a reset takes away what the organisation set up, keeps its mailbox and its mail, and has every conversation sorted again', async () => {
  const stack = await startStack();
  const me = createClient(() => stack.url);
  try {
    const mailbox = await setUp(me, stack);
    const before = (await threads(me)).length;
    assert.equal((await me('POST', '/organization/reset', { password: PASSWORD, name: 'another' })).status, 400, 'the name is the organisation\'s');
    assert.equal((await me('POST', '/organization/reset', { password: PASSWORD, name: 'corp' })).status, 200);
    assert.deepEqual(await counts(me), [1, 0, 0, 1], 'where a thread stands, no line, no board, the general prompt');
    assert.equal((await me('GET', '/me')).body.organization.workflow, 'camps');
    assert.equal(((await me('GET', '/mailboxes')).body as { id: number }[])[0]!.id, mailbox, 'the mailbox is connected still');
    assert.equal((await threads(me)).length, before, 'no conversation is lost');
    assert.deepEqual([(await named(me, /^Demande de devis/)).status, (await named(me, /^Report de/)).status], ['sort', 'sort'], 'what a line had archived is to sort, and so is what a member answered');
    await me('POST', '/organization/furnishing', { workflow: 'inbox', attributes: ['type'], rules: ['aside'] });
    const sorted = (await me('POST', '/rules/sorting/apply')).body.emails as number[];
    assert.ok(sorted.includes((await named(me, /^Report de/)).emailId), 'the rules of the new furnishing speak of what was answered before the reset');
  } finally {
    await stack.stop();
  }
});

test('the welcome places what is still to sort by who wrote last, and leaves what nobody read', async () => {
  const stack = await startStack();
  const me = createClient(() => stack.url);
  try {
    await setUp(me, stack);
    const [quote, meeting] = [await named(me, /^Demande de devis/), await named(me, /^Report de/)];
    assert.equal((await me('POST', '/organization/reset', { password: PASSWORD, name: 'corp' })).status, 200);
    const unread = (await threads(me)).filter((thread) => thread.unread > 0 && ![quote.emailId, meeting.emailId].includes(thread.emailId)).length;
    assert.equal((await me('PUT', '/emails/read', { ids: [quote.emailId, meeting.emailId], read: true })).status, 200);
    const placed = await me('POST', '/rules/welcome/apply');
    assert.equal(placed.status, 200);
    assert.deepEqual([(await named(me, /^Demande de devis/)).status, (await named(me, /^Report de/)).status], ['ours', 'waiting'], 'they wrote last: our camp; we did: theirs');
    assert.equal((await threads(me)).filter((thread) => thread.status === 'sort').length, unread, 'what nobody read stays to sort');
    assert.ok(unread > 0 && placed.body.changed >= 2);
  } finally {
    await stack.stop();
  }
});

test('an organisation just furnished is reset with nothing asked; one that was not is asked the password and the name', async () => {
  const stack = await startStack();
  const me = createClient(() => stack.url);
  try {
    assert.equal((await signUp(me, 'bob@corp.example', 'Corp')).status, 201);
    assert.equal((await me('POST', '/organization/reset', {})).status, 401, 'never furnished, it asks');
    await me('POST', '/organization/furnishing', { workflow: 'desk', attributes: ['priority'] });
    assert.equal((await me('POST', '/organization/reset', { name: 'Corp' })).status, 401, 'a name given is the ceremony, which wants the password');
    assert.equal((await me('POST', '/organization/reset', {})).status, 200);
    assert.deepEqual(await counts(me), [1, 0, 0, 1]);
    assert.equal((await me('POST', '/organization/reset', {})).status, 401, 'once reset, it was furnished never');
  } finally {
    await stack.stop();
  }
});

test('just furnished, what an administrator has applied sorts the mailboxes they do not see too, and tells them nothing of those', async () => {
  const stack = await startStack();
  const [alice, bruno] = [createClient(() => stack.url), createClient(() => stack.url)];
  try {
    assert.equal((await signUp(alice, 'alice@corp.example', 'Corp')).status, 201);
    await join(alice, bruno, 'bruno@corp.example');
    await connectInbox(bruno, stack.imapAccount);
    assert.deepEqual((await alice('GET', '/mailboxes')).body, [], 'the mailbox is Bruno\'s alone');
    const told = async (): Promise<string> => JSON.stringify((await threads(bruno)).map(({ emailId, status, ...thread }) => [emailId, status, (thread as { attributes?: unknown }).attributes]));
    const before = await told();
    assert.deepEqual((await bruno('POST', '/rules/sorting/apply')).body, { changed: 0, emails: [] }, 'no rule yet');
    assert.equal((await alice('POST', '/organization/furnishing', { workflow: 'inbox', attributes: ['type'], rules: ['aside'] })).status, 200);
    assert.deepEqual((await alice('POST', '/rules/sorting/apply')).body, { changed: 0, emails: [] }, 'nothing of a mailbox she may not use is told');
    assert.notEqual(await told(), before, 'and Bruno\'s conversations are sorted by the rules she had applied');
  } finally {
    await stack.stop();
  }
});
