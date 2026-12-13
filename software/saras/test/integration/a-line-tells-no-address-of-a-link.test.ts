// A line of a list tells the start of an email's text. A mail program writes, in the text of an email, the address
// of a link between angle brackets after its words: that address reads as markup in a line, cut as it is, and is not told.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient, signUp } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';

const TEXT = ["Pas mal du tout.", '', '=== Klarify your software: <https://www.enspirit.example/klarify?utm=signature>', 'Bernard <mailto:bernard@enspirit.example>, si a < b > c'];
const EMAIL = ['From: "Bernard" <bernard@enspirit.example>', 'To: me@corp.example', 'Subject: Comment va ?', 'Message-ID: <va-1@enspirit.example>', `Date: ${new Date().toUTCString()}`, 'Content-Type: text/plain; charset=utf-8', '', ...TEXT];
const TOLD = "Pas mal du tout.\n\n=== Klarify your software:\nBernard, si a < b > c";

test('the line of a thread and that of an email tell its text without the addresses of its links, as found or as searched', async () => {
  const stack = await startStack();
  try {
    const me = createClient(() => stack.url);
    assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
    const mailbox = await connectInbox(me, stack.imapAccount);
    await stack.arrives('INBOX', EMAIL);
    await me('POST', `/mailboxes/${mailbox}/fetch`);
    const told = async (path: string, among: 'threads' | 'emails'): Promise<string> => (await me('GET', path)).body[among].find((line: { subject: string }) => line.subject === 'Comment va ?').snippet;
    assert.equal(await told('/threads?box=all', 'threads'), TOLD);
    assert.equal(await told('/emails?box=all', 'emails'), TOLD);
    assert.equal(await told('/emails?box=all&search=klarify', 'emails'), TOLD, 'a word of the address alone is not searched for in the line');
  } finally {
    await stack.stop();
  }
});
