// What becomes of the emails in their mailbox (decision 0100): once the time to take a move back has passed, the software tells a
// real IMAP mailbox what the cases of the organisation want of a thread, marked read, archived, deleted, finding each message by its
// Message-ID, and asks only what differs from what it told before. A move taken back asks nothing; a case written later holds for
// the threads already there; what saras archived goes back when no case wants it, unless the organisation says otherwise. What the
// operations answer and refuse is said by the operations suite.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARCHIVE, READ, QUOTE, move, onAStack, quoteKnownIn, saying, toTell, toldOfTheQuote, whereIsTheQuote } from '../support/mailbox-told.ts';

test('archived, a thread is marked read and archived in the mailbox once its time is up, and put back when it stands there no more', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, READ, ARCHIVE);
  await due();
  await software();
  assert.deepEqual([whereIsTheQuote(stack), await toTell(stack)], [[{ folder: 'INBOX', flags: [] }], 0], 'to sort: nothing is wanted, and nothing is left to tell');
  await move(me, emailId, 'ignored');
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'nothing is done while the move may be taken back');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: ['\\Seen'] }]);
  assert.deepEqual([await toTell(stack), await quoteKnownIn(stack), await toldOfTheQuote(stack)], [0, ['Archive'], { read: true, place: 'archive' }], 'told; known where it was archived, by its number there');
  await move(me, emailId, 'sort');
  await due();
  await software();
  assert.deepEqual([whereIsTheQuote(stack), await toldOfTheQuote(stack)], [[{ folder: 'INBOX', flags: ['\\Seen'] }], { read: true, place: null }], 'put back, and read still');
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  assert.deepEqual(await quoteKnownIn(stack), ['INBOX'], 'known by its new number: fetched again, it is the same email');
}));

test('a move taken back asks nothing; a case written later holds for the threads already there, and taken away, what it archived goes back', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, READ);
  await move(me, emailId, 'none');
  await move(me, emailId, 'sort');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'back to sort before its time: the mailbox never heard of it');
  await move(me, emailId, 'none');
  await due();
  await software();
  const [archive] = await saying(me, mailbox, ARCHIVE);
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: ['\\Seen'] }], 'it stood in Solved before the case was written');
  assert.equal((await me('DELETE', `/sorting-lines/${archive}`)).status, 200);
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: ['\\Seen'] }], 'no case wants it archived any more');
}));

test('an organisation may leave what saras archived where it is; put back again, it goes back', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, ARCHIVE);
  assert.equal((await me('PUT', '/organization', { putsBack: false })).status, 200);
  assert.equal((await me('GET', '/me')).body.organization.putsBack, false);
  await move(me, emailId, 'none');
  await due();
  await software();
  await move(me, emailId, 'todo');
  await due();
  await software();
  assert.deepEqual([whereIsTheQuote(stack), await toldOfTheQuote(stack)], [[{ folder: 'Archive', flags: [] }], { read: false, place: 'archive' }], 'left archived, and known so');
  assert.equal((await me('PUT', '/organization', { putsBack: true })).status, 200);
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }]);
  assert.deepEqual([(await me('PUT', '/organization', { putsBack: 'sometimes' })).body.code], ['organization.invalidPuttingBack']);
}));

test('a thread a sorting line starts in Archived at a fetch is archived in the mailbox too', onAStack(async ({ stack, me, mailbox, software, due }) => {
  await saying(me, mailbox, ARCHIVE);
  await me('POST', '/sorting-lines', { pattern: '@shop.example', mailbox, gives: { status: 'ignored' } });
  stack.arrives('INBOX', ['From: news@shop.example', 'To: me@corp.example', 'Subject: Nos soldes', 'Message-ID: <soldes-1@shop.example>', `Date: ${new Date().toUTCString()}`, '', 'Soldes.']);
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  await due();
  await software();
  assert.deepEqual(stack.folderHolds('Archive').filter((m) => m.raw.includes('Nos soldes')).map((m) => m.flags), [[]], 'archived, not marked read: no case says so');
  assert.equal(stack.folderHolds('INBOX').some((m) => m.raw.includes('Nos soldes')), false);
}));

test('deleted wins over archived once its days have passed: the emails go to the bin of the mailbox, from where saras archived them', onAStack(async ({ stack, me, mailbox, emailId, software, due, days }) => {
  await saying(me, mailbox, ARCHIVE, { standingIn: ['sink'], afterDays: 3, subject: 'devis', effect: 'delete' });
  await move(me, emailId, 'ignored');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: [] }], 'archived at once; not deleted yet');
  await days(2);
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: [] }], 'two days: not yet');
  await days(1);
  await software();
  assert.deepEqual([whereIsTheQuote(stack), await quoteKnownIn(stack), await toldOfTheQuote(stack)], [[{ folder: 'Trash', flags: [] }], ['Trash'], { read: false, place: 'bin' }], 'three days: in the bin, without waiting for Undo');
  await move(me, emailId, 'sort');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Trash', flags: [] }], 'what is in the bin is never taken out');
}));
