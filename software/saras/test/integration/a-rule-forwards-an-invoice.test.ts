// A sorting line on a conversation that starts may speak of an email with a file and forward it (decision 0154): at the fetch where
// the conversation starts, a new email leaves to the address it says, as the member who wrote it, with the files of the email read
// from the mailbox; it forwards nothing from before it was written, nor what it does not speak of.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, signUp } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const TOKEN = 'the-software-token-of-the-test-0123456789';
const PDF = Buffer.from('%PDF-1.4 an invoice\n');

/** An email from the supplier, dated `ago` milliseconds before now, with a PDF when `withFile`. */
const fromSupplier = (id: string, subject: string, withFile: boolean, ago = 0): string[] => [
  'From: Billing <billing@supplier.example>', 'To: me@corp.example', `Subject: ${subject}`, `Message-ID: <${id}@supplier.example>`,
  `Date: ${new Date(Date.now() - ago).toUTCString()}`, 'MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary="mix"', '',
  ...['--mix', 'Content-Type: text/plain; charset=utf-8', '', 'Please find our invoice attached.'],
  ...(withFile ? ['--mix', 'Content-Type: application/pdf; name="invoice.pdf"', 'Content-Disposition: attachment; filename="invoice.pdf"', 'Content-Transfer-Encoding: base64', '', PDF.toString('base64')] : []),
  '--mix--',
];

let stack: Stack;
const me = createClient(() => stack.url);
const anonymous = createClient(() => stack.url);
const software = (path: string) => anonymous('POST', `/software${path}`, {}, { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` });
let mailbox: number;
const toOdoo = () => stack.outbox.filter((sent) => /^To: books@odoo\.example\r$/m.test(sent.raw));

before(async () => {
  stack = await startStack({ env: { SOFTWARE_TOKEN: TOKEN } });
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  mailbox = await connectInbox(me, stack.imapAccount, true);
});
after(() => stack.stop());

test('a line speaks of files and forwards on a conversation that starts only, to an address', async () => {
  const line = { pattern: 'billing@supplier.example', subject: 'invoice', files: true, forwardTo: 'books@odoo.example', mailbox, gives: { status: 'closed' } };
  assert.equal((await me('POST', '/sorting-lines', { ...line, forwardTo: 'not an address' })).body.code, 'rules.invalidForward');
  assert.equal((await me('POST', '/sorting-lines', { ...line, on: 'write', standingIn: ['closed'] })).body.code, 'rules.forwardAtStartOnly');
  const written = await me('POST', '/sorting-lines', line);
  assert.equal(written.status, 200);
  assert.deepEqual([written.body.line.files, written.body.line.forwardTo], [true, 'books@odoo.example']);
});

test('the email that starts a conversation the line speaks of leaves to the address, with its file read from the mailbox', async () => {
  stack.arrives('INBOX', fromSupplier('inv-1', 'Invoice 2026-118', true));
  stack.arrives('INBOX', fromSupplier('inv-2', 'Invoice 2026-119', false));
  stack.arrives('INBOX', fromSupplier('inv-0', 'Invoice 2026-117', true, 86_400_000));
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  assert.equal((await software('/deliver-new-emails')).status, 200);
  const [sent, ...more] = toOdoo();
  assert.equal(more.length, 0, 'neither the email without a file nor the one from before the line is forwarded');
  assert.match(sent!.raw, /^Subject: Fwd: Invoice 2026-118\r$/m);
  assert.match(sent!.raw, /^Content-Disposition: attachment; filename=invoice\.pdf\r$/m);
  assert.ok(sent!.raw.includes(PDF.toString('base64')));
  const kept = await stack.db.query<{ status: string; attachments_json: string }>(`SELECT t.status, e.attachments_json FROM emails e JOIN threads t ON t.id = e.thread_ref WHERE e.sent AND e.subject = 'Fwd: Invoice 2026-118'`);
  assert.deepEqual(kept.map((row) => row.status), ['closed'], 'the forward begins a thread of its own, solved');
  assert.deepEqual(JSON.parse(kept[0]!.attachments_json).map((file: { name: string }) => file.name), ['invoice.pdf']);
});

test('a conversation fetched again starts no second forward', async () => {
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  await software('/deliver-new-emails');
  assert.equal(toOdoo().length, 1);
});
