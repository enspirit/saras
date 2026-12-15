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

/** Where the request for a quote is in the mailbox, and its flags. */
const whereIsTheQuote = (stack: Stack): { folder: string; flags: string[] }[] =>
  ['INBOX', 'Archive'].flatMap((folder) => stack.folderHolds(folder).filter((m) => m.raw.includes(QUOTE)).map((m) => ({ folder, flags: m.flags })));

const move = async (me: ApiClient, emailId: number, status: string) => assert.equal((await me('POST', `/emails/${emailId}/status`, { status })).status, 200);

test('archived, a thread is marked read and archived in the mailbox once its time is up, and put back when it comes back', async () => {
  const { stack, me, mailbox, emailId, software, due } = await begun();
  try {
    const switches = { read: true, archive: true, back: true, archiveFolder: 'Archive' };
    assert.deepEqual((await me('PUT', `/mailboxes/${mailbox}/mirror`, switches)).body, switches);
    await move(me, emailId, 'ignored');
    await software();
    assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'nothing is done while the move may be taken back');
    await due();
    await software();
    assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: ['\\Seen'] }]);
    assert.deepEqual(await stack.db.query('SELECT count(*)::int AS n FROM threads WHERE mirror_from IS NOT NULL'), [{ n: 0 }], 'handed over, owed no more');
    await move(me, emailId, 'sort');
    await due();
    await software();
    assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: ['\\Seen'] }], 'put back, and read still');
  } finally {
    await stack.stop();
  }
});

test('a move taken back owes nothing; a mailbox with no switch on is left as it is, and owes nothing either', async () => {
  const { stack, me, mailbox, emailId, software, due } = await begun();
  try {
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
  } finally {
    await stack.stop();
  }
});

test('a thread a sorting line starts in Archived at a fetch is archived in the mailbox too', async () => {
  const { stack, me, mailbox, software, due } = await begun();
  try {
    await me('PUT', `/mailboxes/${mailbox}/mirror`, { archive: true, archiveFolder: 'Archive' });
    await me('POST', '/sorting-lines', { pattern: '@shop.example', mailbox, gives: { status: 'ignored' } });
    stack.arrives('INBOX', ['From: news@shop.example', 'To: me@corp.example', 'Subject: Nos soldes', 'Message-ID: <soldes-1@shop.example>', `Date: ${new Date().toUTCString()}`, '', 'Soldes.']);
    await me('POST', `/mailboxes/${mailbox}/fetch`);
    await due();
    await software();
    assert.deepEqual(stack.folderHolds('Archive').filter((m) => m.raw.includes('Nos soldes')).map((m) => m.flags), [[]], 'archived, not marked read: that switch is off');
    assert.equal(stack.folderHolds('INBOX').some((m) => m.raw.includes('Nos soldes')), false);
  } finally {
    await stack.stop();
  }
});
