// A line of recipients offers the addresses a member has met in the emails they may see: who wrote them, and to whom they were
// written or copied. Each once, under the name it was last met with, the most often met first; never the mailbox's own address,
// and nothing of an organisation to another.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient, signUp } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';

const email = (n: number, from: string, cc: string): string[] => [
  `From: ${from}`, 'To: me@corp.example', `Cc: ${cc}`, `Subject: Devis ${n}`, `Message-ID: <devis-${n}@devis-nord.example>`,
  `Date: ${new Date(Date.now() - (10 - n) * 60_000).toUTCString()}`, 'Content-Type: text/plain; charset=utf-8', '', 'Bonjour.',
];

/** A member of an organisation whose mailbox received two emails from the same company, and what that member is offered as typed. */
async function aMemberWhoMet(stack: Awaited<ReturnType<typeof startStack>>): Promise<(typed: string, who?: ReturnType<typeof createClient>) => Promise<unknown>> {
  const me = createClient(() => stack.url);
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  const mailbox = await connectInbox(me, stack.imapAccount);
  await stack.arrives('INBOX', email(1, 'claire@devis-nord.example', '"Paul Novak" <paul@devis-nord.example>'));
  await stack.arrives('INBOX', email(2, '"Claire Martin" <Claire@devis-nord.example>', 'compta@devis-nord.example'));
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  return async (typed, who = me) => (await who('GET', `/addresses?search=${encodeURIComponent(typed)}`)).body.addresses;
}

test('the addresses met are offered as typed, each once, the most often met first, the mailbox and other organisations left out', async () => {
  const stack = await startStack();
  try {
    const offered = await aMemberWhoMet(stack);
    assert.deepEqual(await offered('devis-nord'), [
      { name: 'Claire Martin', address: 'claire@devis-nord.example' },
      { name: '', address: 'compta@devis-nord.example' },
      { name: 'Paul Novak', address: 'paul@devis-nord.example' },
    ], 'who wrote twice comes first, once, under the name she last wrote with');
    assert.deepEqual(await offered('novak'), [{ name: 'Paul Novak', address: 'paul@devis-nord.example' }], 'a name is searched as the address is');
    assert.deepEqual(await offered('corp'), [], 'the mailbox is not offered to write to itself');
    assert.deepEqual(await offered(' '), [], 'nothing typed, nothing offered');
    const other = createClient(() => stack.url);
    assert.equal((await signUp(other, 'ann@elsewhere.example')).status, 201);
    assert.deepEqual(await offered('devis-nord', other), [], 'nothing of an organisation is offered in another');
  } finally {
    await stack.stop();
  }
});
