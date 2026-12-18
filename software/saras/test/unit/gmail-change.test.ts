// What a move asks of a Gmail mailbox (decisions 0098, 0111), against a stand-in of the Gmail API: the messages of the thread are
// asked by the numbers Gmail gave them, each with a light call, and changed in one call. A message the mailbox no longer holds is
// passed; a Message-ID is never searched for, and an email without one is changed as the others. A member reading them has them
// lose UNREAD, or given it again (decision 0112).
import test from 'node:test';
import assert from 'node:assert/strict';
import type { MailboxChange } from '../../src/domain/model/mailbox.ts';
import { createGmailProvider } from '../../src/tooling/mail/gmail.ts';
import { gmailHost } from '../support/gmail-host.ts';
import { received } from '../support/mail-of-a-host.ts';

const NOTHING: MailboxChange = { messageIds: [], providerIds: [], archive: false, back: false, trash: false, watched: 'INBOX', archiveFolder: null };

function mailboxOf() {
  const host = gmailHost([received('quote', 2), received('again', 1, { thread: 'thread-quote' }), received('other', 1)]);
  const asked: string[] = [];
  const fetchImpl: typeof host.fetch = (input, init) => (asked.push(decodeURIComponent(String(input))), host.fetch(input, init));
  const provider = createGmailProvider({ email: 'me@corp.example', display_name: '' }, { getAccessToken: async () => 'access', fetchImpl });
  return { host, asked, change: (moved: Partial<MailboxChange>) => provider.change!([{ ...NOTHING, ...moved }]), mark: (ids: string[], read: boolean) => provider.mark!({ ...NOTHING, providerIds: ids, read }) };
}

test('archived: each of its messages is asked by its number, then all lose the label of the folder watched, at once', async () => {
  const { host, asked, change } = mailboxOf();
  await change({ messageIds: ['<quote@client.example>'], providerIds: ['id-quote', 'id-again', 'id-again', 'id-gone'], archive: true });
  assert.deepEqual(asked.map((url) => url.replace(/^.*\/gmail\/v1\/users\/me/, '')), [
    '/messages/id-quote?format=minimal',
    '/messages/id-again?format=minimal',
    '/messages/id-gone?format=minimal',
    '/messages/batchModify',
  ], 'one light call a message, each once, no search, one change');
  assert.deepEqual(host.changed(), [{ ids: ['id-quote', 'id-again'], removeLabelIds: ['INBOX'], addLabelIds: [] }]);
});

test('put back: its messages are given the label of the folder watched again', async () => {
  const { host, change } = mailboxOf();
  await change({ providerIds: ['id-quote'], back: true, watched: 'Label_7' });
  assert.deepEqual(host.changed(), [{ ids: ['id-quote'], removeLabelIds: [], addLabelIds: ['Label_7'] }]);
});

test('what asks nothing, or finds nothing, changes nothing and asks the mailbox no more than it must', async () => {
  const { host, asked, change } = mailboxOf();
  await change({ providerIds: ['id-quote'] });
  assert.equal(asked.length, 0);
  await change({ providerIds: ['id-gone'], archive: true });
  assert.equal(asked.length, 1);
  assert.deepEqual(host.changed(), []);
});

test('read: the messages still there lose UNREAD, in one call; unread, they are given it again', async () => {
  const { host, mark } = mailboxOf();
  await mark(['id-quote', 'id-gone'], true);
  await mark(['id-again'], false);
  assert.deepEqual(host.changed(), [{ ids: ['id-quote'], removeLabelIds: ['UNREAD'], addLabelIds: [] }, { ids: ['id-again'], removeLabelIds: [], addLabelIds: ['UNREAD'] }]);
});
