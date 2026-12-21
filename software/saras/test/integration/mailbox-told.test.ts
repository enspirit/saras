// What becomes of the emails in their mailbox, where something is in the way (decision 0100): a mailbox that fails, one whose
// archive folder is gone, a thread that changes while its mailbox is asked, a case that asks a value, an email that joins. And a
// member reading what saras archived, which is marked read where it is (decision 0112).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARCHIVE, QUOTE, move, onAStack, saying, toTell, whereIsTheQuote } from '../support/mailbox-told.ts';
import { toTellSince, told } from '../../src/domain/emails/state/told.ts';

test('a mailbox that fails is asked again a while after', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, ARCHIVE);
  const watchingTheArchive = await me('PUT', `/mailboxes/${mailbox}/folder`, { folder: 'Archive' });
  assert.deepEqual([watchingTheArchive.status, watchingTheArchive.body.code], [400, 'mailboxes.archiveIsWatched'], 'nor is its archive one to watch');
  await stack.db.run(`UPDATE accounts SET folder = 'Gone' WHERE id = $1`, [mailbox]);
  await move(me, emailId, 'closed');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }]);
  assert.deepEqual(await stack.db.query(`SELECT tell_after > now() + interval '10 minutes' AS waits FROM threads WHERE tell_after IS NOT NULL`), [{ waits: true }], 'left to wait');
  await stack.db.run(`UPDATE accounts SET folder = 'INBOX' WHERE id = $1`, [mailbox]);
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'not asked before its time');
  await stack.db.run('UPDATE threads SET tell_after = now()');
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: [] }], 'asked again once it is');
}));

test('a mailbox whose archive folder is gone forgets it, changes nothing, and archives once its manager names another', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, ARCHIVE);
  await stack.db.run(`UPDATE accounts SET archive_folder = 'Gone' WHERE id = $1`, [mailbox]);
  await move(me, emailId, 'closed');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }], 'nothing is changed');
  assert.deepEqual(await stack.db.query('SELECT archive_folder FROM accounts WHERE id = $1', [mailbox]), [{ archive_folder: null }], 'forgotten: its page asks for one');
  await software();
  assert.deepEqual([whereIsTheQuote(stack), await toTell(stack)], [[{ folder: 'INBOX', flags: [] }], 0], 'nowhere to archive: not asked for ever');
  assert.equal((await me('PUT', `/mailboxes/${mailbox}/archive-folder`, { folder: 'Archive' })).status, 200);
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: [] }], 'archived, now that it has where');
}));

test('a thread that changes while its mailbox is asked is still to tell', onAStack(async ({ stack, me, mailbox, emailId, due }) => {
  await saying(me, mailbox, ARCHIVE);
  await move(me, emailId, 'closed');
  await due();
  const read = (await toTellSince(stack.db, 60, 200)).find((thread) => thread.status === 'closed')!;
  // The job asked the mailbox to archive; meanwhile the thread was put back in an active step; then the job notes what it told.
  await move(me, emailId, 'ours');
  await told(stack.db, read, { place: 'archive' });
  assert.deepEqual(await stack.db.query('SELECT told_place AS place, tell_since IS NOT NULL AS "toTell" FROM threads WHERE id = $1', [read.thread]), [{ place: 'archive', toTell: true }], 'known archived, and to tell again: put back');
}));

test('a case that asks a value of a thread holds for one that has it, as soon as it has it', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  const topic: string = (await me('POST', '/attributes', { name: 'Topic', values: ['Sales', 'Billing'] })).body.key;
  await saying(me, mailbox, { ...ARCHIVE, having: { [topic]: ['1'] } });
  assert.equal((await me('PUT', `/emails/${emailId}/attributes/${topic}`, { value: '2' })).status, 200);
  await move(me, emailId, 'closed');
  await due();
  await software();
  assert.deepEqual([whereIsTheQuote(stack), await toTell(stack)], [[{ folder: 'INBOX', flags: [] }], 0], 'Billing: left where it is, and nothing more is to tell');
  assert.equal((await me('PUT', `/emails/${emailId}/attributes/${topic}`, { value: '1' })).status, 200);
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: [] }], 'Sales, in Solved: archived, without a move');
}));

test('an email that joins an archived thread is archived with it', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, ARCHIVE);
  await move(me, emailId, 'dropped');
  await due();
  await software();
  const quote = stack.folderHolds('Archive').find((m) => m.raw.includes(QUOTE))!.raw;
  const [, id, from] = /Message-ID: (<[^>]+>)[\s\S]*?/i.exec(quote)!.concat(/^From: (.*)$/im.exec(quote)![1]);
  stack.arrives('INBOX', [`From: ${from}`, 'To: me@corp.example', `Subject: Re: ${QUOTE}`, 'Message-ID: <relance-1@client.example>', `In-Reply-To: ${id}`, `References: ${id}`, `Date: ${new Date().toUTCString()}`, '', 'Avez-vous bien recu ma demande ?']);
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  await due();
  await software();
  const held = (folder: string) => stack.folderHolds(folder).filter((m) => m.raw.includes(QUOTE)).map((m) => [m.raw.includes('relance-1') ? 'reply' : 'quote', ...m.flags]);
  assert.deepEqual([held('INBOX'), held('Archive').sort()], [[], [['quote'], ['reply']]], 'an archived conversation does not come back to sort: its new email is told what the thread is');
  assert.equal(await toTell(stack), 0);
}));

test('an email saras archived is marked read where it is when a member reads it, and unread again', onAStack(async ({ stack, me, mailbox, emailId, software, due }) => {
  await saying(me, mailbox, ARCHIVE);
  await move(me, emailId, 'closed');
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: [] }]);
  assert.equal((await me('PUT', '/emails/read', { ids: [emailId], read: true })).status, 200);
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: ['\\Seen'] }]);
  assert.equal((await me('PUT', '/emails/read', { ids: [emailId], read: false })).status, 200);
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'Archive', flags: [] }]);
}));
