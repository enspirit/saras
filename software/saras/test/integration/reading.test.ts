// Read and unread (decision 0112): an email is fetched read when its mailbox has it read, unread otherwise; a conversation is unread
// while one of its emails is; a member marks emails read, or unread, and their IMAP mailbox is told in the same request; what the
// mailbox sent stays read; and what one may not see is not found. What the operation answers and refuses is said by the
// operations suite.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QUOTE, onAStack, whereIsTheQuote } from '../support/mailbox-told.ts';

interface Line { id: number; emailId: number; subject: string; unread: number }

test('a fetched email is unread unless its mailbox has it read, and a conversation says how many of its emails are unread', onAStack(async ({ stack, me, mailbox }) => {
  stack.placed('INBOX', ['\\Seen'], new Date(), ['From: ann@client.example', 'To: me@corp.example', 'Subject: Already read', 'Message-ID: <read-1@client.example>', '', 'Seen.'].join('\r\n'));
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  const threads = (await me('GET', '/threads?box=all')).body.threads as Line[];
  const quote = threads.find((t) => t.subject === QUOTE)!;
  assert.deepEqual([quote.unread, threads.find((t) => t.subject === 'Already read')?.unread], [1, 0]);
  assert.equal((await me('PUT', '/emails/read', { ids: [quote.emailId], read: true })).status, 200);
  assert.equal(((await me('GET', '/threads?box=all')).body.threads as Line[]).find((t) => t.id === quote.id)!.unread, 0, 'every email of it read');
}));

test('the process filtered on what is unread tells the conversations nobody read, and on what is read, those a member read', onAStack(async ({ me, emailId }) => {
  const unread = async () => (await me('POST', '/boards/process', { filter: { unread: true } })).body as { threads: Line[]; counts: Record<string, number> };
  const told = async (): Promise<boolean> => (await unread()).threads.some((t) => t.emailId === emailId);
  const asRead = async (): Promise<boolean> => ((await me('POST', '/boards/process', { filter: { unread: false } })).body.threads as Line[]).some((t) => t.emailId === emailId && t.unread === 0);
  const { threads, counts } = await unread();
  assert.ok(threads.every((t) => t.unread > 0) && Object.values(counts).reduce((sum, n) => sum + n, 0) === threads.length);
  assert.deepEqual([await told(), await asRead()], [true, false]);
  await me('PUT', '/emails/read', { ids: [emailId], read: true });
  assert.deepEqual([await told(), await asRead()], [false, true], 'read');
  await me('PUT', '/emails/read', { ids: [emailId], read: false });
  assert.deepEqual([await told(), await asRead()], [true, false], 'and marked unread again');
}));

test('a member reads an email: marked read in saras and in the mailbox at once; marked unread, both again', onAStack(async ({ stack, me, emailId }) => {
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }]);
  assert.equal((await me('PUT', '/emails/read', { ids: [emailId], read: true })).status, 200);
  assert.deepEqual([whereIsTheQuote(stack), await stack.db.query('SELECT read FROM emails WHERE id = $1', [emailId])], [[{ folder: 'INBOX', flags: ['\\Seen'] }], [{ read: true }]]);
  assert.equal((await me('PUT', '/emails/read', { ids: [emailId], read: false })).status, 200);
  assert.deepEqual(whereIsTheQuote(stack), [{ folder: 'INBOX', flags: [] }]);
  const refused = await me('PUT', '/emails/read', { ids: [emailId, 999999], read: true });
  assert.deepEqual([refused.status, refused.body.code, whereIsTheQuote(stack)], [404, 'emails.notFound', [{ folder: 'INBOX', flags: [] }]], 'nothing marked when one is not seen');
  assert.equal((await me('PUT', '/emails/read', { ids: [emailId], read: 'yes' })).status, 400);
}));

test('what the mailbox sent stays read', onAStack(async ({ stack, me, emailId }) => {
  assert.equal((await me('POST', `/emails/${emailId}/send`, { html: '<p>Merci.</p>', to: ['claire@client.example'] })).status, 200);
  assert.equal((await me('POST', `/emails/${emailId}/send-now`)).status, 200);
  const [reply] = await stack.db.query<{ id: number; read: boolean }>('SELECT id, read FROM emails WHERE sent');
  assert.equal(reply!.read, true);
  assert.equal((await me('PUT', '/emails/read', { ids: [reply!.id], read: false })).status, 200);
  assert.deepEqual(await stack.db.query('SELECT read FROM emails WHERE id = $1', [reply!.id]), [{ read: true }]);
}));
