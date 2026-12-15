// The mailbox follows the steps, when its switches say so (decision 0091): once the time to take a move back has passed, the
// software marks read what left the source step, archives what reached a done or a sink step, and puts back what came back from
// one, in a real IMAP mailbox, finding each message by its Message-ID. A move taken back owes nothing; a mailbox with no switch on
// is left as it is. What the operations answer and refuse is said by the operations suite.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import { handedOver } from '../../src/domain/emails/state/owed.ts';
import type { Owed } from '../../src/domain/emails/state/owed.ts';
import type { Stack } from '../support/stack.ts';

const TOKEN = 'the-software-token-of-the-test-0123456789';
const QUOTE = 'Demande de devis pour 20 licences';

interface Begun { stack: Stack; me: ApiClient; mailbox: number; emailId: number; software: () => Promise<unknown>; due: () => Promise<unknown> }

async function begun(): Promise<Begun> {
  const stack = await startStack({ env: { SOFTWARE_TOKEN: TOKEN } });
  const me = createClient(() => stack.url);
  const anonymous = createClient(() => stack.url);
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  const mailbox = await connectInbox(me, stack.imapAccount, true);
  const threads = (await me('GET', '/threads?box=all')).body.threads as { emailId: number; subject: string }[];
  const emailId = threads.find((t) => t.subject === QUOTE)!.emailId;
  const software = async () => assert.equal((await anonymous('POST', '/software/mirror-moves', {}, { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` })).status, 200);
  // The time to take a move back is the time a reply waits, an hour under the tests: what is owed is dated back, rather than waited
  // for, and so is what the mailbox held then.
  const due = async () => {
    await stack.db.run(`UPDATE threads SET mirror_since = mirror_since - interval '2 hours' WHERE mirror_from IS NOT NULL`);
    await stack.db.run(`UPDATE emails SET created_at = created_at - interval '2 hours'`);
  };
  return { stack, me, mailbox, emailId, software, due };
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

/** Where the request for a quote is in the mailbox, and its flags. */
const whereIsTheQuote = (stack: Stack): { folder: string; flags: string[] }[] =>
  ['INBOX', 'Archive'].flatMap((folder) => stack.folderHolds(folder).filter((m) => m.raw.includes(QUOTE)).map((m) => ({ folder, flags: m.flags })));

const move = async (me: ApiClient, emailId: number, status: string) => assert.equal((await me('POST', `/emails/${emailId}/status`, { status })).status, 200);

/** The folders saras knows the request for a quote in, and whether it knows it by the number IMAP gives it there. */
const quoteKnownIn = async (stack: Stack): Promise<string[]> =>
  (await stack.db.query<{ folder: string; numbered: boolean }>(`SELECT folder, provider_id LIKE '%:%' AS numbered FROM emails WHERE subject = $1`, [QUOTE])).map((e) => `${e.folder}${e.numbered ? '' : '?'}`);

/** What the threads owe their mailbox: the step it knows, and whether it is owed; and the whole, as the job reads it. */
const owing = (stack: Stack) => stack.db.query<{ from: string; since: boolean }>('SELECT mirror_from AS "from", mirror_since IS NOT NULL AS since FROM threads WHERE mirror_from IS NOT NULL');
const owedNow = async (stack: Stack): Promise<Owed> =>
  (await stack.db.query<Owed>(`SELECT id AS thread, account_id AS mailbox, mirror_from AS "from", status AS "to", mirror_since::text AS since FROM threads WHERE mirror_from IS NOT NULL`))[0]!;

test('archived, a thread is marked read and archived in the mailbox once its time is up, and put back when it comes back', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  const switches = { read: true, archive: true, back: true, archiveFolder: 'Archive' };
  assert.deepEqual((await me('PUT', `/mailboxes/${mailbox}/mirror`, switches)).body, switches);
  await move(me, emailId, 'ignored');
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'nothing is done while the move may be taken back');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: ['\\Seen'] }]);
  assert.deepEqual([await owing(stack), await quoteKnownIn(stack)], [[], ['Archive']], 'handed over; known where it was archived, by its number there');
  await move(me, emailId, 'sort');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: ['\\Seen'] }], 'put back, and read still');
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  assert.deepEqual(await quoteKnownIn(stack), ['INBOX'], 'known by its new number: fetched again, it is the same email');
}));

test('a move taken back owes nothing; a mailbox with no switch on is left as it is, and owes nothing either', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await me('PUT', `/mailboxes/${mailbox}/mirror`, { read: true, archive: true, archiveFolder: 'Archive' });
  await move(me, emailId, 'none');
  await move(me, emailId, 'sort');
  assert.deepEqual(await stack.db.query('SELECT count(*)::int AS n FROM threads WHERE mirror_from IS NOT NULL'), [{ n: 0 }]);
  await me('PUT', `/mailboxes/${mailbox}/mirror`, {});
  await move(me, emailId, 'todo');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }]);
  assert.deepEqual(await stack.db.query('SELECT count(*)::int AS n FROM threads WHERE mirror_from IS NOT NULL'), [{ n: 0 }]);
}));

test('a thread a sorting line starts in Archived at a fetch is archived in the mailbox too', onAStack(async ({ stack, me, mailbox, software, due }) => {
  await me('PUT', `/mailboxes/${mailbox}/mirror`, { archive: true, archiveFolder: 'Archive' });
  await me('POST', '/sorting-lines', { pattern: '@shop.example', mailbox, gives: { status: 'ignored' } });
  stack.arrives('INBOX', ['From: news@shop.example', 'To: me@corp.example', 'Subject: Nos soldes', 'Message-ID: <soldes-1@shop.example>', `Date: ${new Date().toUTCString()}`, '', 'Soldes.']);
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  await due();
  await software();
  assert.deepEqual(stack.folderHolds('Archive').filter((m) => m.raw.includes('Nos soldes')).map((m) => m.flags), [[]], 'archived, not marked read: that switch is off');
  assert.equal(stack.folderHolds('INBOX').some((m) => m.raw.includes('Nos soldes')), false);
}));

test('a mailbox that fails is asked again a while after, and holds up no other move', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await me('PUT', `/mailboxes/${mailbox}/mirror`, { archive: true, archiveFolder: 'Archive' });
  const watchingTheArchive = await me('PUT', `/mailboxes/${mailbox}/folder`, { folder: 'Archive' });
  assert.deepEqual([watchingTheArchive.status, watchingTheArchive.body.code], [400, 'mailboxes.archiveIsWatched'], 'nor is its archive one to watch');
  await stack.db.run(`UPDATE accounts SET archive_folder = 'Gone' WHERE id = $1`, [mailbox]);
  await move(me, emailId, 'none');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }]);
  assert.deepEqual(await stack.db.query(`SELECT mirror_after > now() + interval '10 minutes' AS waits FROM threads WHERE mirror_from IS NOT NULL`), [{ waits: true }], 'left to wait');
  await stack.db.run(`UPDATE accounts SET archive_folder = 'Archive' WHERE id = $1`, [mailbox]);
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'not asked before its time');
  await stack.db.run('UPDATE threads SET mirror_after = now()');
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: [] }], 'asked again once it is');
}));

test('a thread moved while its mailbox is asked owes the move from where the mailbox now knows it', onAStack(async ({ stack, me, mailbox, emailId, due }) => {
  await me('PUT', `/mailboxes/${mailbox}/mirror`, { archive: true, back: true, archiveFolder: 'Archive' });
  await move(me, emailId, 'none');
  await due();
  const read = await owedNow(stack);
  // The job asked the mailbox to archive; meanwhile the thread was put back in an active step; then the job hands the archive over.
  await move(me, emailId, 'todo');
  await handedOver(stack.db, read);
  assert.deepEqual(await owing(stack), [{ from: 'none', since: true }], 'it owes the move from Solved: put back');
  // Taken back to To sort meanwhile, which the trigger reads as owing nothing: it owes the move from Solved all the same.
  await stack.db.run(`UPDATE threads SET mirror_from = 'sort', mirror_since = $1::timestamptz WHERE mirror_from IS NOT NULL`, [read.since]);
  await move(me, emailId, 'sort');
  await handedOver(stack.db, read);
  assert.deepEqual(await owing(stack), [{ from: 'none', since: true }]);
  await move(me, emailId, 'none');
  await handedOver(stack.db, { ...read, since: '2000-01-01' });
  assert.deepEqual(await owing(stack), [], 'back in Solved meanwhile: nothing more to hand');
}));
