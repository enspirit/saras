// What becomes of the emails in their mailbox (decision 0100): once the time to take a move back has passed, the software tells a
// real IMAP mailbox what the cases of the organisation want of a thread, archived, deleted, finding each message by its
// Message-ID, and asks only what differs from what it told before. A move taken back asks nothing; a case written later holds for
// the threads already there; what saras archived goes back when no case wants it, unless the organisation says otherwise; what it
// put in the bin is forgotten in saras (decision 0132). What the
// operations answer and refuse is said by the operations suite.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { told } from '../../src/domain/emails/state/told.ts';
import { ARCHIVE, QUOTE, move, onAStack, quoteKnownIn, saying, toTell, toldOfTheQuote, whereIsTheQuote } from '../support/mailbox-told.ts';

test('archived, a thread is archived in the mailbox once its time is up, and put back when it stands there no more', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, ARCHIVE);
  await due();
  await software();
  assert.deepEqual([whereIsTheQuote(stack), await toTell(stack)], [[{ folder: 'INBOX', flags: [] }], 0], 'to sort: nothing is wanted, and nothing is left to tell');
  await move(me, emailId, 'dropped');
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'nothing is done while the move may be taken back');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: [] }], 'archived, and not marked read: a member reads it');
  assert.deepEqual([await toTell(stack), await quoteKnownIn(stack), await toldOfTheQuote(stack)], [0, ['Archive'], { place: 'archive' }], 'told; known where it was archived, by its number there');
  await move(me, emailId, 'sort');
  await due();
  await software();
  assert.deepEqual([whereIsTheQuote(stack), await toldOfTheQuote(stack)], [[{ folder: 'INBOX', flags: [] }], { place: null }], 'put back');
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  assert.deepEqual(await quoteKnownIn(stack), ['INBOX'], 'known by its new number: fetched again, it is the same email');
}));

test('a move taken back asks nothing; a case written later holds for the threads already there, and taken away, what it archived goes back', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  const look = async () => (await due(), await software());
  const [first] = await saying(me, mailbox, ARCHIVE);
  await move(me, emailId, 'closed');
  await move(me, emailId, 'sort');
  await look();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'back to sort before its time: the mailbox never heard of it');
  assert.equal((await me('DELETE', `/sorting-lines/${first}`)).status, 200);
  await move(me, emailId, 'closed');
  await look();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'no case: nothing changes');
  const [archive] = await saying(me, mailbox, ARCHIVE);
  await look();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: [] }], 'it stood in Solved before the case was written');
  assert.equal((await me('DELETE', `/sorting-lines/${archive}`)).status, 200);
  await look();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'no case wants it archived any more');
}));

test('an organisation may leave what saras archived where it is; put back again, it goes back', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, ARCHIVE);
  assert.equal((await me('PUT', '/organization', { putsBack: false })).status, 200);
  assert.equal((await me('GET', '/me')).body.organization.putsBack, false);
  await move(me, emailId, 'closed');
  await due();
  await software();
  await move(me, emailId, 'ours');
  await due();
  await software();
  assert.deepEqual([whereIsTheQuote(stack), await toldOfTheQuote(stack)], [[{ folder: 'Archive', flags: [] }], { place: 'archive' }], 'left archived, and known so');
  assert.equal((await me('PUT', '/organization', { putsBack: true })).status, 200);
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }]);
  assert.deepEqual([(await me('PUT', '/organization', { putsBack: 'sometimes' })).body.code], ['organization.invalidPuttingBack']);
}));

test('a thread a sorting line starts in Archived at a fetch is archived in the mailbox too', onAStack(async ({ stack, me, mailbox, software, due }) => {
  await saying(me, mailbox, ARCHIVE);
  await me('POST', '/sorting-lines', { pattern: '@shop.example', mailbox, gives: { status: 'dropped' } });
  stack.arrives('INBOX', ['From: news@shop.example', 'To: me@corp.example', 'Subject: Nos soldes', 'Message-ID: <soldes-1@shop.example>', `Date: ${new Date().toUTCString()}`, '', 'Soldes.']);
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  await due();
  await software();
  assert.deepEqual(stack.folderHolds('Archive').filter((m) => m.raw.includes('Nos soldes')).map((m) => m.flags), [[]], 'archived, not marked read: no case says so');
  assert.equal(stack.folderHolds('INBOX').some((m) => m.raw.includes('Nos soldes')), false);
}));

test('deleted wins over archived once its days have passed: the emails go to the bin of the mailbox, from where saras archived them, and saras forgets the thread', onAStack(async ({ stack, me, mailbox, emailId, software, due, days }) => {
  await saying(me, mailbox, ARCHIVE, { standingIn: ['sink'], afterDays: 3, subject: 'devis', effect: 'delete' });
  await move(me, emailId, 'dropped');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: [] }], 'archived at once; not deleted yet');
  await days(2);
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: [] }], 'two days: not yet');
  await days(1);
  await software();
  assert.deepEqual([whereIsTheQuote(stack), await quoteKnownIn(stack), (await me('GET', `/emails/${emailId}`)).status], [[{ folder: 'Trash', flags: [] }], [], 404], 'three days: in the bin, without waiting for Undo; forgotten in saras');
  stack.arrives('INBOX', ['From: "Claire Martin" <claire@client.example>', 'To: me@corp.example', `Subject: Re: ${QUOTE}`, 'Message-ID: <devis-4@client.example>', 'In-Reply-To: <devis-1@client.example>', `Date: ${new Date().toUTCString()}`, '', 'Une autre question.']);
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  const threads = (await me('GET', '/threads?box=all')).body.threads as { subject: string; status: string }[];
  assert.deepEqual(threads.filter((t) => t.subject.includes(QUOTE)).map((t) => t.status), ['sort'], 'a reply that comes later starts it anew');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack).map(({ folder }) => folder), ['INBOX', 'Trash'], 'and stays where it came: what is in the bin is never taken out');
}));

test('a thread whose emails the mailbox did not put in its bin is not forgotten: its owner had moved them by hand', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, { standingIn: ['sink'], effect: 'delete' });
  stack.takenAway('INBOX', QUOTE);
  await move(me, emailId, 'dropped');
  await due();
  await software();
  assert.deepEqual([whereIsTheQuote(stack), await quoteKnownIn(stack), await toldOfTheQuote(stack)], [[], ['INBOX'], { place: 'bin' }], 'nothing landed in the bin: saras keeps it');
}));

test('a thread whose reply is leaving is forgotten once it left', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, { standingIn: ['sink'], effect: 'delete' });
  await move(me, emailId, 'dropped');
  await due();
  const [{ thread }] = await stack.db.query<{ thread: number }>('SELECT thread_ref AS thread FROM emails WHERE id = $1', [emailId]);
  await stack.db.run(`INSERT INTO replies (email_id, mode, final_text, leaves_at) VALUES ($1, 'leaving', 'Merci', now() + interval '1 hour')`, [emailId]);
  await software();
  assert.deepEqual([whereIsTheQuote(stack), await quoteKnownIn(stack), await toTell(stack)], [[{ folder: 'Trash', flags: [] }], ['Trash'], 1], 'in the bin; kept while its reply waits to leave');
  await stack.db.run(`UPDATE replies SET mode = 'sent' WHERE email_id = $1`, [emailId]);
  await due();
  await software();
  assert.deepEqual([await quoteKnownIn(stack), await stack.db.query('SELECT id FROM threads WHERE id = $1', [thread])], [[], []], 'forgotten once it left');
}));

test('a case of hours waits for them: not before, and at once after, without waiting for Undo', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, { standingIn: ['waiting'], afterHours: 4, effect: 'archive' });
  await move(me, emailId, 'waiting');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'just moved: not yet');
  const back = (hours: number) => stack.db.run(`UPDATE threads SET stood_since = stood_since - make_interval(hours => $1), came_at = came_at - make_interval(hours => $1), told_at = told_at - make_interval(hours => $1)`, [hours]);
  await back(3);
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'three hours: not yet');
  await back(1);
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: [] }], 'four hours: archived');
}));

test('an email a fetch keeps while its thread is told is still told what its thread is, at the next look', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, ARCHIVE);
  await move(me, emailId, 'closed');
  await due();
  await software();
  const [{ thread, since }] = await stack.db.query<{ thread: number; since: string }>(`SELECT t.id AS thread, (now() - interval '1 hour')::text AS since FROM threads t JOIN emails e ON e.thread_ref = t.id WHERE e.subject = $1`, [QUOTE]);
  stack.arrives('INBOX', ['From: "Claire Martin" <claire@client.example>', 'To: me@corp.example', `Subject: Re: ${QUOTE}`, 'Message-ID: <devis-3@client.example>', 'In-Reply-To: <devis-1@client.example>', `Date: ${new Date().toUTCString()}`, '', 'Une autre précision.']);
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  // A look that read the thread before the fetch was kept, and is noted as told after it: it saw nothing of the reply.
  await told(stack.db, { thread, since, seen: new Date(Date.now() + 60_000).toISOString() }, { place: 'archive' });
  await due();
  await software();
  assert.deepEqual(stack.folderHolds('Archive').filter((m) => m.raw.includes(QUOTE)).length, 2, 'the reply is archived all the same');
}));

test('a reset asks the mailbox nothing: what saras archived there stays archived, and is no longer known as archived by it', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  assert.equal((await me('POST', '/organization/furnishing', { workflow: 'camps', attributes: [] })).status, 200, 'just furnished: reset with no ceremony');
  await saying(me, mailbox, ARCHIVE);
  await move(me, emailId, 'closed');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: [] }], 'archived by a case');
  assert.equal((await me('POST', '/organization/reset', {})).status, 200);
  await due();
  await software();
  assert.deepEqual([whereIsTheQuote(stack), await toldOfTheQuote(stack), await toTell(stack)], [[{ folder: 'Archive', flags: [] }], { place: null }, 0], 'left where it is, with nothing left to tell');
}));
