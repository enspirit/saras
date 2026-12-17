// What a move asks of a Gmail mailbox (decision 0098), against a stand-in of the Gmail API: the messages of the thread are found by
// their Message-ID, wherever they are filed, one list for each, and changed in one call. A message the mailbox no longer holds is passed.
import test from 'node:test';
import assert from 'node:assert/strict';
import type { MailboxChange } from '../../src/domain/model/mailbox.ts';
import { createGmailProvider } from '../../src/tooling/mail/gmail.ts';
import { searchOf } from '../../src/tooling/mail/gmail/change.ts';
import { gmailHost } from '../support/gmail-host.ts';
import { received } from '../support/mail-of-a-host.ts';

const NOTHING: MailboxChange = { messageIds: [], read: false, archive: false, back: false, trash: false, watched: 'INBOX', archiveFolder: null };

function mailboxOf() {
  const host = gmailHost([received('quote', 2), received('again', 1, { thread: 'thread-quote' }), received('other', 1)]);
  const asked: string[] = [];
  const fetchImpl: typeof host.fetch = (input, init) => (asked.push(decodeURIComponent(String(input))), host.fetch(input, init));
  const provider = createGmailProvider({ email: 'me@corp.example', display_name: '' }, { getAccessToken: async () => 'access', fetchImpl });
  return { host, asked, change: (moved: Partial<MailboxChange>) => provider.change!([{ ...NOTHING, ...moved }]) };
}

test('read and archived: each of its messages is found by its Message-ID, then all lose UNREAD and the label of the folder watched, at once', async () => {
  const { host, asked, change } = mailboxOf();
  await change({ messageIds: ['<quote@client.example>', '<again@client.example>', '<gone@client.example>'], read: true, archive: true });
  assert.equal(asked.length, 4, 'one list a Message-ID, one change');
  assert.deepEqual(asked.slice(0, 3).map((url) => url.replace(/^.*\/messages\?/, '')), [
    'maxResults=10&q=rfc822msgid:quote@client.example',
    'maxResults=10&q=rfc822msgid:again@client.example',
    'maxResults=10&q=rfc822msgid:gone@client.example',
  ]);
  assert.deepEqual(host.changed(), [{ ids: ['id-quote', 'id-again'], removeLabelIds: ['UNREAD', 'INBOX'], addLabelIds: [] }]);
});

test('a Message-ID is searched for bare; one that says nothing once bared is not searched for, which Gmail would refuse', () => {
  const cases: [string, string | null][] = [
    ['<quote@client.example>', 'rfc822msgid:quote@client.example'],
    ['<CAK+x=y/z@mail.gmail.com>', 'rfc822msgid:CAK+x=y/z@mail.gmail.com'],
    [' <"odd" (part)@host.example> ', 'rfc822msgid:oddpart@host.example'],
    ['<>', null],
    ['', null],
  ];
  for (const [messageId, q] of cases) assert.equal(searchOf(messageId), q, messageId);
});

test('put back: its messages are given the label of the folder watched again', async () => {
  const { host, change } = mailboxOf();
  await change({ messageIds: ['<quote@client.example>'], back: true, watched: 'Label_7' });
  assert.deepEqual(host.changed(), [{ ids: ['id-quote'], removeLabelIds: [], addLabelIds: ['Label_7'] }]);
});

test('what asks nothing, or finds nothing, changes nothing and asks the mailbox no more than it must', async () => {
  const { host, asked, change } = mailboxOf();
  await change({ messageIds: ['<quote@client.example>'] });
  assert.equal(asked.length, 0);
  await change({ messageIds: ['<gone@client.example>'], read: true });
  assert.equal(asked.length, 1);
  assert.deepEqual(host.changed(), []);
});
