// A sorting line may speak of who an email was sent to, in To or Cc (decision 0159): a group whose mail arrives in the mailbox of a
// member. At a fetch, where a conversation starts and where someone writes in one again; saved, on what is to sort already; and at
// the clock, on a conversation that rests or a case of the mailbox. What the operations answer and refuse is said by their suite.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const TOKEN = 'the-software-token-of-the-test-0123456789';
const GROUP = 'security@corp.example';

const soon = (minutes: number): string => new Date(Date.now() + minutes * 60_000).toUTCString();
const email = (id: string, subject: string, to: string[], minutes: number): string[] => [
  'From: ann@client.example', ...to, `Subject: ${subject}`, `Message-ID: <${id}@client.example>`, `Date: ${soon(minutes)}`,
  'Content-Type: text/plain; charset=utf-8', '', 'Bonjour.',
];

interface Begun { stack: Stack; me: ApiClient; mailbox: number; fetch: () => Promise<unknown>; stands: (subject: string) => Promise<string> }

/** A test on a stack of its own, with its mailbox connected, stopped after it. */
const onAStack = (fn: (begun: Begun) => Promise<void>) => async (): Promise<void> => {
  const stack = await startStack({ env: { SOFTWARE_TOKEN: TOKEN } });
  try {
    const me = createClient(() => stack.url);
    assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
    const mailbox = await connectInbox(me, stack.imapAccount, true);
    const fetch = () => me('POST', `/mailboxes/${mailbox}/fetch`);
    const stands = async (subject: string) => (await stack.db.query<{ status: string }>('SELECT t.status FROM threads t JOIN emails e ON e.thread_ref = t.id WHERE e.subject = $1', [subject]))[0]!.status;
    await fn({ stack, me, mailbox, fetch, stands });
  } finally {
    await stack.stop();
  }
};

const write = async (me: ApiClient, line: object) => {
  const written = await me('POST', '/sorting-lines', { gives: {}, ...line });
  assert.equal(written.status, 200, JSON.stringify(written.body));
  return written.body;
};

test('what is sent to a group, in To or in Cc, starts where its line says; the rest stays to sort', onAStack(async ({ stack, me, fetch, stands }) => {
  const { line } = await write(me, { sentTo: 'Security@Corp.Example', gives: { status: 'ours' } });
  assert.deepEqual([line.sentTo, line.pattern, line.subject], [GROUP, null, null]);
  stack.arrives('INBOX', email('to', 'A flaw', [`To: Security <${GROUP}>`], 1));
  stack.arrives('INBOX', email('cc', 'Another flaw', ['To: me@corp.example', `Cc: ${GROUP}`], 2));
  stack.arrives('INBOX', email('me', 'Lunch', ['To: me@corp.example'], 3));
  await fetch();
  assert.deepEqual([await stands('A flaw'), await stands('Another flaw'), await stands('Lunch')], ['ours', 'ours', 'sort']);
}));

test('saved, it moves what is to sort already, and taken back puts it there again; a line is one per who it was sent to', onAStack(async ({ stack, me, fetch, stands }) => {
  stack.arrives('INBOX', email('cc', 'A flaw', ['To: me@corp.example', `Cc: ${GROUP}`], 1));
  await fetch();
  const { line, changed, emails } = await write(me, { sentTo: GROUP, gives: { status: 'ours' } });
  assert.deepEqual([changed, await stands('A flaw')], [1, 'ours']);
  const other = await write(me, { sentTo: 'sales@corp.example', gives: { status: 'closed' } });
  assert.notEqual(other.line.id, line.id);
  const again = await write(me, { sentTo: GROUP, gives: { status: 'ours' } });
  assert.deepEqual([again.line.id, again.was], [line.id, { status: 'ours' }], 'the same line, said again');
  await me('POST', `/sorting-lines/${line.id}/take-back`, { gives: line.gives, was: null, emails });
  assert.equal(await stands('A flaw'), 'sort');
}));

test('someone writes to the group in a conversation that stands elsewhere, and its line brings it back; not when they leave it out', onAStack(async ({ stack, me, fetch, stands }) => {
  await write(me, { sentTo: GROUP, on: 'write', standingIn: ['closed'], gives: { status: 'ours' } });
  await write(me, { sentTo: 'me@corp.example', gives: { status: 'closed' } });
  stack.arrives('INBOX', email('one', 'Lunch', ['To: me@corp.example'], 1));
  await fetch();
  const answer = (id: string, to: string[], minutes: number) => ['In-Reply-To: <one@client.example>', ...email(id, 'Re: Lunch', to, minutes)];
  stack.arrives('INBOX', answer('two', ['To: me@corp.example'], 2));
  await fetch();
  assert.equal(await stands('Lunch'), 'closed');
  stack.arrives('INBOX', answer('three', ['To: me@corp.example', `Cc: ${GROUP}`], 3));
  await fetch();
  assert.equal(await stands('Lunch'), 'ours');
}));

test('what was sent to the group rests, and its line gives it a step; a case archives it in the mailbox; the rest is left', onAStack(async ({ stack, me, mailbox, fetch, stands }) => {
  await me('PUT', `/mailboxes/${mailbox}/archive-folder`, { folder: 'Archive' });
  await write(me, { sentTo: '@corp.example', gives: { status: 'waiting' } });
  stack.arrives('INBOX', email('to', 'A flaw', [`To: ${GROUP}`], 1));
  stack.arrives('INBOX', email('me', 'Lunch', ['To: me@corp.example'], 2));
  await fetch();
  await write(me, { sentTo: GROUP, on: 'stay', standingIn: ['waiting'], afterDays: 7, gives: { status: 'closed' } });
  await write(me, { sentTo: GROUP, on: 'in', standingIn: ['closed'], effect: 'archive' });
  await stack.db.run(`UPDATE threads SET stood_since = stood_since - interval '9 days', came_at = came_at - interval '9 days', stay_seen = NULL`);
  const clock = async (job: string) => assert.equal((await createClient(() => stack.url)('POST', `/software/${job}`, {}, { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` })).status, 200);
  await clock('apply-stay-rules');
  assert.deepEqual([await stands('A flaw'), await stands('Lunch')], ['closed', 'waiting']);
  await stack.db.run(`UPDATE threads SET tell_since = 'epoch' WHERE tell_since IS NOT NULL`);
  await clock('apply-mailbox-rules');
  assert.deepEqual(['Subject: A flaw', 'Subject: Lunch'].map((said) => stack.folderHolds('Archive').some((m) => m.raw.includes(said))), [true, false]);
}));

test('a line of files alone is kept (decision 0154)', onAStack(async ({ me }) => {
  assert.equal((await write(me, { files: true, gives: { status: 'closed' } })).line.files, true);
}));
