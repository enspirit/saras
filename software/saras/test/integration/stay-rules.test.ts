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
    await stack.db.run(`UPDATE threads SET stood_since = stood_since - make_interval(days => $1), stay_seen = stay_seen - make_interval(days => $1), owed_since = owed_since - make_interval(days => $1)`, [n]);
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
const heldIn = (stack: Stack, folder: string): number => stack.folderHolds(folder).length;

test('Solved for seven days, a thread is given what the sorting line says: Archived; one that stands elsewhere, or for less, is left', onAStack(async ({ stack, me, emailId, clock, days }) => {
  await write(me, { on: 'stay', standingIn: ['none'], afterDays: 7, gives: { status: 'ignored' } });
  await move(me, emailId, 'none');
  await days(6);
  await clock();
  assert.equal(await stepOfTheQuote(stack), 'none', 'six days: not yet');
  await days(1);
  await clock();
  assert.equal(await stepOfTheQuote(stack), 'ignored');
  assert.deepEqual(await stack.db.query(`SELECT status, count(*)::int AS n FROM threads WHERE status <> 'sort' GROUP BY status`), [{ status: 'ignored', n: 1 }], 'those to sort stand as they did');
  assert.deepEqual(await stack.db.query(`SELECT stood_since > now() - interval '1 minute' AS anew, stay_seen FROM threads WHERE status = 'ignored'`), [{ anew: true, stay_seen: null }], 'it stands in Archived since now');
}));

test('archived for three days, a newsletter is deleted in the mailbox: put in its bin; a line reads a thread once, and one written later reads those that stand', onAStack(async ({ stack, me, mailbox, emailId, clock, days }) => {
  const inbox = heldIn(stack, 'INBOX');
  await move(me, emailId, 'ignored');
  await days(4);
  const line = await write(me, { on: 'stay', standingIn: ['sink'], afterDays: 3, subject: 'no such words', asks: ['delete'] });
  await clock();
  assert.deepEqual(whereIsTheQuote(stack), ['INBOX'], 'the line does not speak of it');
  await write(me, { on: 'stay', standingIn: ['sink'], afterDays: 3, subject: 'devis', asks: ['read', 'delete'], replacing: line });
  await clock();
  assert.deepEqual([whereIsTheQuote(stack), heldIn(stack, 'INBOX'), stack.folderHolds('Trash').map((m) => m.flags)], [['Trash'], inbox - 1, [['\\Seen']]], 'written since: it reads the thread that stands already');
  assert.deepEqual(await stack.db.query('SELECT folder FROM emails WHERE subject = $1', [QUOTE]), [{ folder: 'Trash' }], 'known where it is now');
  assert.equal(await stepOfTheQuote(stack), 'ignored', 'in saras it stands where it did');
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  await clock();
  assert.equal(heldIn(stack, 'Trash'), 1);
}));

test('a mailbox line on a move may ask to delete, from the folder it archives in too', onAStack(async ({ stack, me, mailbox, emailId, clock, days }) => {
  assert.equal((await me('PUT', `/mailboxes/${mailbox}/archive-folder`, { folder: 'Archive' })).status, 200);
  await write(me, { on: 'move', reaching: ['done'], asks: ['archive'] });
  await write(me, { on: 'move', reaching: ['sink'], asks: ['delete'] });
  await move(me, emailId, 'none');
  await days(1);
  await clock('apply-mailbox-rules');
  assert.deepEqual(whereIsTheQuote(stack), ['Archive']);
  await move(me, emailId, 'ignored');
  await days(1);
  await clock('apply-mailbox-rules');
  assert.deepEqual(whereIsTheQuote(stack), ['Trash']);
}));

test('a line on a stay says its steps and its days, and gives or asks', onAStack(async ({ me }) => {
  const refused = async (line: object) => ((r) => [r.status, r.body.code])(await me('POST', '/sorting-lines', { gives: {}, ...line }));
  assert.deepEqual(await refused({ on: 'stay', standingIn: ['none'], gives: { status: 'ignored' } }), [400, 'rules.invalidDays']);
  assert.deepEqual(await refused({ on: 'stay', afterDays: 7, gives: { status: 'ignored' } }), [400, 'rules.invalidSteps']);
  assert.deepEqual(await refused({ on: 'stay', standingIn: ['none'], afterDays: 7 }), [400, 'rules.givesNothing']);
  assert.deepEqual(await refused({ on: 'move', asks: ['delete', 'archive'] }), [400, 'rules.invalidAsks']);
  const sorting = await write(me, { on: 'stay', standingIn: ['none'], afterDays: 7, gives: { status: 'ignored' } });
  const asking = await write(me, { on: 'stay', standingIn: ['none'], afterDays: 7, asks: ['archive'] });
  const later = await write(me, { on: 'stay', standingIn: ['none'], afterDays: 30, gives: { status: 'ignored' } });
  assert.equal(new Set([sorting, asking, later]).size, 3, 'a sorting rule, a mailbox rule and another delay are three lines');
  const lines = (await me('GET', '/sorting-lines')).body as { id: number; afterDays: number | null; asks: string[] | null }[];
  assert.deepEqual(lines.map((l) => [l.afterDays, l.asks]).sort(), [[30, null], [7, ['archive']], [7, null]].sort());
}));
