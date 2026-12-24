// A forward carries the files of the email it forwards (decision 0153): each is attached to the new email by its place in that
// email, and the server reads it again from the mailbox, where it stays; it never passes through the browser.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, signUp } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const PDF = Buffer.from('%PDF-1.4 an invoice\n');
const INVOICE = [
  'From: Billing <billing@supplier.example>',
  'To: me@corp.example',
  'Subject: Invoice 2026-118',
  'Message-ID: <invoice-118@supplier.example>',
  'MIME-Version: 1.0',
  'Content-Type: multipart/mixed; boundary="mix"',
  '',
  ...['--mix', 'Content-Type: text/plain; charset=utf-8', '', 'Please find our invoice attached.'],
  ...['--mix', 'Content-Type: application/pdf; name="invoice-118.pdf"', 'Content-Disposition: attachment; filename="invoice-118.pdf"', 'Content-Transfer-Encoding: base64', '', PDF.toString('base64')],
  '--mix--',
];

let stack: Stack;
const me = createClient(() => stack.url);
const eve = createClient(() => stack.url);
let mailboxId: number;
let invoice: number;

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  assert.equal((await signUp(eve, 'eve@elsewhere.example')).status, 201);
  mailboxId = await connectInbox(me, stack.imapAccount, true);
  stack.arrives('INBOX', INVOICE);
  await me('POST', `/mailboxes/${mailboxId}/fetch`);
  invoice = (await me('GET', '/threads?box=sort')).body.threads[0].emailId;
});
after(() => stack.stop());

test('a file of an email is attached to a new email from the mailbox, and leaves with it', async () => {
  const { id } = (await me('POST', '/new-email/save-as-draft', { mailboxId, subject: 'Fwd: Invoice 2026-118', html: '<p>For the books.</p>' })).body;
  const attached = await me('POST', '/new-email/attach-file', { id, email: invoice, place: 0, name: 'invoice-118.pdf' });
  assert.deepEqual([attached.status, attached.body.file.name, attached.body.file.type, attached.body.file.size], [201, 'invoice-118.pdf', 'application/pdf', PDF.length]);
  assert.equal((await me('POST', '/new-email/send', { id, mailboxId, subject: 'Fwd: Invoice 2026-118', html: '<p>For the books.</p>', to: ['books@odoo.example'] })).status, 200);
  assert.equal((await me('POST', '/new-email/send-now', { id })).status, 200);
  const sent = stack.outbox.at(-1)!.raw;
  assert.match(sent, /^Content-Disposition: attachment; filename=invoice-118\.pdf\r$/m);
  assert.ok(sent.includes(PDF.toString('base64')), 'the bytes of the file leave as the mailbox gave them');
});

test('a file that cannot be read from the mailbox is refused with why, and nothing waits', async () => {
  const { id } = (await me('POST', '/new-email/save-as-draft', { mailboxId, subject: 'Fwd: Invoice 2026-118' })).body;
  assert.equal((await me('POST', '/new-email/attach-file', { id, email: invoice, place: 3 })).body.code, 'emails.attachmentNotFound');
  assert.equal((await eve('POST', '/new-email/attach-file', { email: invoice, place: 0 })).status, 404, 'an email of another organisation is not found');
  assert.deepEqual((await me('GET', `/new-emails/${id}`)).body.files, []);
});
