// The lines on a stay (decision 0099): once a thread has stood in a step for the days a line says, the clock gives it what a sorting
// line says, and does in a real IMAP mailbox what a mailbox line asks, which may be to delete: its emails go to the mailbox's bin.
// A line reads a thread once while it stands there; one written later reads the threads that stand already. Deleted may also be
// asked at a move. What the operations answer and refuse is said by the operations suite.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const TOKEN = 'the-software-token-of-the-test-0123456789';
const QUOTE = 'Demande de devis pour 20 licences';

interface Begun { stack: Stack; me: ApiClient; mailbox: number; emailId: number; clock: (job?: string) => Promise<void>; days: (n: number) => Promise<void> }

async function begun(): Promise<Begun> {
  const stack = await startStack({ env: { SOFTWARE_TOKEN: TOKEN } });
  const me = createClient(() => stack.url);
  const anonymous = createClient(() => stack.url);
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  const mailbox = await connectInbox(me, stack.imapAccount, true);
  const threads = (await me('GET', '/threads?box=all')).body.threads as { emailId: number; subject: string }[];
  const emailId = threads.find((t) => t.subject === QUOTE)!.emailId;
  const clock = async (job = 'apply-stay-rules') => assert.equal((await anonymous('POST', `/software/${job}`, {}, { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` })).status, 200);
  // Days are not waited for: since when the threads stand where they do is dated back, and so is all that waits on a time.
  const days = async (n: number) => {
    await stack.db.run(`UPDATE threads SET stood_since = stood_since - make_interval(days => $1), came_at = came_at - make_interval(days => $1), stay_seen = stay_seen - make_interval(days => $1)`, [n]);
    await stack.db.run(`UPDATE emails SET created_at = created_at - make_interval(days => $1)`, [n]);
    await stack.db.run(`UPDATE sorting_lines SET written_at = written_at - make_interval(days => $1)`, [n]);
  };
  return { stack, me, mailbox, emailId, clock, days };
}

/** A test on a stack of its own, stopped after it. */
const onAStack = (fn: (begun: Begun) => Promise<void>) => async (): Promise<void> => {
  const it = await begun();
  try {
    await fn(it);
  } finally {
    await it.stack.stop();
  }
};

const write = async (me: ApiClient, line: object): Promise<number> => {
  const written = await me('POST', '/sorting-lines', { gives: {}, ...line });
  assert.equal(written.status, 200, JSON.stringify(written.body));
  return written.body.line.id;
};
const move = async (me: ApiClient, emailId: number, status: string) => assert.equal((await me('POST', `/emails/${emailId}/status`, { status })).status, 200);
const stepOfTheQuote = async (stack: Stack): Promise<string> => (await stack.db.query<{ status: string }>('SELECT t.status FROM threads t JOIN emails e ON e.thread_ref = t.id WHERE e.subject = $1', [QUOTE]))[0]!.status;
const whereIsTheQuote = (stack: Stack): string[] => ['INBOX', 'Archive', 'Trash'].filter((folder) => stack.folderHolds(folder).some((m) => m.raw.includes(QUOTE)));

test('Solved for seven days, a thread is given what the sorting line says: Archived; one that stands elsewhere, or for less, is left', onAStack(async ({ stack, me, emailId, clock, days }) => {
  await write(me, { on: 'stay', standingIn: ['closed'], afterDays: 7, gives: { status: 'dropped' } });
  await move(me, emailId, 'closed');
  await days(6);
  await clock();
  assert.equal(await stepOfTheQuote(stack), 'closed', 'six days: not yet');
  await days(1);
  await clock();
  assert.equal(await stepOfTheQuote(stack), 'dropped');
  assert.deepEqual(await stack.db.query(`SELECT status, count(*)::int AS n FROM threads WHERE status <> 'sort' GROUP BY status`), [{ status: 'dropped', n: 1 }], 'those to sort stand as they did');
  assert.deepEqual(await stack.db.query(`SELECT stood_since > now() - interval '1 minute' AS anew, stay_seen FROM threads WHERE status = 'dropped'`), [{ anew: true, stay_seen: null }], 'it stands in Archived since now');
}));

test('a line on a stay says its steps and its days, and gives; one written later reads the threads that stand already, once', onAStack(async ({ stack, me, emailId, clock, days }) => {
  const refused = async (line: object) => ((r) => [r.status, r.body.code])(await me('POST', '/sorting-lines', { gives: {}, ...line }));
  assert.deepEqual(await refused({ on: 'stay', standingIn: ['closed'], gives: { status: 'dropped' } }), [400, 'rules.invalidDays']);
  assert.deepEqual(await refused({ on: 'stay', afterDays: 7, gives: { status: 'dropped' } }), [400, 'rules.invalidSteps']);
  assert.deepEqual(await refused({ on: 'stay', standingIn: ['closed'], afterDays: 7 }), [400, 'rules.givesNothing']);
  assert.deepEqual(await refused({ on: 'stay', standingIn: ['closed'], afterDays: 7, effect: 'archive' }), [400, 'rules.invalidEffect']);
  await move(me, emailId, 'closed');
  await days(8);
  const sorting = await write(me, { on: 'stay', standingIn: ['closed'], afterDays: 7, gives: { status: 'dropped' } });
  const later = await write(me, { on: 'stay', standingIn: ['closed'], afterDays: 30, gives: { status: 'dropped' } });
  assert.notEqual(sorting, later, 'another delay is another line');
  await clock();
  assert.equal(await stepOfTheQuote(stack), 'dropped', 'written since: it reads the thread that stands already');
  assert.deepEqual(whereIsTheQuote(stack), ['INBOX'], 'and asks its mailbox nothing');
}));
