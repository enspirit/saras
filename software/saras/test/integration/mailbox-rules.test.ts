// What becomes of the emails in their mailbox (decision 0100): once the time to take a move back has passed, the software tells a
// real IMAP mailbox what the cases of the organisation want of a thread, marked read, archived, deleted, finding each message by its
// Message-ID, and asks only what differs from what it told before. A move taken back asks nothing; a case written later holds for
// the threads already there; what saras archived goes back when no case wants it, unless the organisation says otherwise. What the
// operations answer and refuse is said by the operations suite.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { told } from '../../src/domain/emails/state/told.ts';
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

test('a case of no delay marks read every email of a conversation, the one that started it and those that joined it since', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, { standingIn: ['todo', 'sent', 'none', 'ignored'], effect: 'read' });
  await move(me, emailId, 'sent');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: ['\\Seen'] }], 'as soon as it stands there, once Undo is gone');
  stack.arrives('INBOX', ['From: "Claire Martin" <claire@client.example>', 'To: me@corp.example', `Subject: Re: ${QUOTE}`, 'Message-ID: <devis-2@client.example>', 'In-Reply-To: <devis-1@client.example>', 'References: <devis-1@client.example>', `Date: ${new Date().toUTCString()}`, '', 'Une précision.']);
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  await due();
  await software();
  assert.deepEqual(stack.folderHolds('INBOX').filter((m) => m.raw.includes(QUOTE)).map((m) => m.flags), [['\\Seen'], ['\\Seen']], 'the reply that joined is marked read too');
}));

test('a case of hours waits for them: not before, and at once after, without waiting for Undo', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, { standingIn: ['sent'], afterHours: 4, effect: 'read' });
  await move(me, emailId, 'sent');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'just moved: not yet');
  const back = (hours: number) => stack.db.run(`UPDATE threads SET stood_since = stood_since - make_interval(hours => $1), told_at = told_at - make_interval(hours => $1)`, [hours]);
  await back(3);
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'three hours: not yet');
  await back(1);
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: ['\\Seen'] }], 'four hours: marked read');
}));

test('an email a fetch keeps while its thread is told is still told what its thread is, at the next look', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, { standingIn: ['todo', 'sent', 'none', 'ignored'], effect: 'read' });
  await move(me, emailId, 'sent');
  await due();
  await software();
  const [{ thread, since }] = await stack.db.query<{ thread: number; since: string }>(`SELECT t.id AS thread, (now() - interval '1 hour')::text AS since FROM threads t JOIN emails e ON e.thread_ref = t.id WHERE e.subject = $1`, [QUOTE]);
  stack.arrives('INBOX', ['From: "Claire Martin" <claire@client.example>', 'To: me@corp.example', `Subject: Re: ${QUOTE}`, 'Message-ID: <devis-3@client.example>', 'In-Reply-To: <devis-1@client.example>', `Date: ${new Date().toUTCString()}`, '', 'Une autre précision.']);
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  // A look that read the thread before the fetch was kept, and is noted as told after it: it saw nothing of the reply.
  await told(stack.db, { thread, since, seen: new Date(Date.now() + 60_000).toISOString() }, { read: true, place: null });
  await due();
  await software();
  assert.deepEqual(stack.folderHolds('INBOX').filter((m) => m.raw.includes(QUOTE)).map((m) => m.flags), [['\\Seen'], ['\\Seen']], 'the reply is marked read all the same');
}));

test('answered from To sort, then solved: the email answered is marked read, not only the reply', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, { standingIn: ['todo', 'sent', 'none', 'ignored'], effect: 'read' });
  assert.equal((await me('POST', `/emails/${emailId}/send`, { html: '<p>Merci.</p>', to: ['claire@client.example'] })).status, 200);
  assert.equal((await me('POST', `/emails/${emailId}/send-now`)).status, 200);
  await move(me, emailId, 'none');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: ['\\Answered', '\\Seen'] }]);
}));
