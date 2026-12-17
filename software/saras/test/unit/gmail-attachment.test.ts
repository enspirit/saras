// A file attached to an email of a Gmail mailbox, read again, against a stand-in of the Gmail API as its documentation says it
// answers (users.messages.get, users.messages.attachments.get): a file is at its place among the parts that carry a name, as the
// email lists them, or by the Content-ID its HTML names it with; its content is in the part when it is small, and asked for by its identifier otherwise.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGmailProvider } from '../../src/tooling/mail/gmail.ts';
import { gmailToEmail } from '../../src/tooling/mail/gmail/message.ts';
import type { GmailMessage } from '../../src/tooling/mail/gmail/message.ts';
import type { Fetch } from '../../src/tooling/fetch.ts';

const b64 = (bytes: string | Buffer): string => Buffer.from(bytes).toString('base64url');
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0xff, 0xfe]);

/** A reply from Outlook as Gmail hands it over: a logo shown in the HTML, then a contract; the small note carries its content. */
const message: GmailMessage = {
  id: 'g1',
  threadId: 't1',
  internalDate: '1795000000000',
  payload: {
    mimeType: 'multipart/mixed',
    headers: [{ name: 'From', value: 'claire@client.example' }],
    parts: [
      {
        mimeType: 'multipart/related',
        parts: [
          { mimeType: 'text/html', body: { data: b64('<p><img src="cid:image001.png@01DB"></p>') } },
          { mimeType: 'image/png', filename: 'image001.png', headers: [{ name: 'Content-ID', value: '<image001.png@01DB>' }], body: { attachmentId: 'ANGjdJ_logo', size: PNG.length } },
          { mimeType: 'image/gif', headers: [{ name: 'Content-Id', value: '<ii_unnamed>' }], body: { data: b64('GIF89a'), size: 6 } },
        ],
      },
      { mimeType: 'application/pdf', filename: 'contrat.pdf', body: { attachmentId: 'ANGjdJ_contract', size: 7 } },
      { mimeType: 'text/plain', filename: 'note.txt', body: { data: b64('Merci'), size: 5 } },
    ],
  },
};

const ATTACHMENTS: Record<string, string> = { ANGjdJ_logo: b64(PNG), ANGjdJ_contract: b64('%PDF-1.') };

function mailbox() {
  const asked: string[] = [];
  const fetchImpl: Fetch = async (input) => {
    const path = new URL(String(input)).pathname.replace('/gmail/v1/users/me', '');
    asked.push(path);
    const file = /^\/messages\/g1\/attachments\/(.+)$/.exec(path);
    if (path === '/messages/g1') return Response.json(message);
    if (file && ATTACHMENTS[file[1]!]) return Response.json({ size: 0, data: ATTACHMENTS[file[1]!] });
    return Response.json({ error: { code: 404 } }, { status: 404 });
  };
  const provider = createGmailProvider({ email: 'me@corp.example', display_name: '' }, { getAccessToken: async () => 'access', fetchImpl });
  const email = (providerId: string) => ({ providerId, folder: 'INBOX' });
  return {
    asked,
    read: (providerId: string, place: number) => provider.files!(email(providerId), [{ place }]).then(([file]) => file),
    shown: (...contentIds: string[]) => provider.files!(email('g1'), contentIds.map((contentId) => ({ contentId }))),
  };
}

test('a Gmail mailbox hands its files over, each at the place the email lists it', async () => {
  const { read } = mailbox();
  const listed = gmailToEmail(message).attachments.map((a) => a.name);
  assert.deepEqual(listed, ['image001.png', 'contrat.pdf', 'note.txt']);
  for (const [place, name] of listed.entries()) assert.equal((await read('g1', place))?.name, name);
});

test('a file Gmail keeps apart is asked for by its identifier; a small one is read in the message, with no other call', async () => {
  const { read, asked } = mailbox();
  const logo = await read('g1', 0);
  assert.deepEqual(logo, { name: 'image001.png', type: 'image/png', content: PNG });
  assert.deepEqual(asked, ['/messages/g1', '/messages/g1/attachments/ANGjdJ_logo']);
  asked.length = 0;
  const note = await read('g1', 2);
  assert.deepEqual(note, { name: 'note.txt', type: 'text/plain', content: Buffer.from('Merci') });
  assert.deepEqual(asked, ['/messages/g1']);
});

test('no such file, or a message the mailbox no longer has, is nothing', async () => {
  const { read } = mailbox();
  assert.equal(await read('g1', 3), null);
  assert.equal(await read('gone', 0), null);
});

test('an image the HTML names by its Content-ID is found among the parts, with a name or without, in one reading of the message', async () => {
  const { shown, asked } = mailbox();
  const [logo, unnamed, none] = await shown('image001.png@01DB', 'ii_unnamed', 'nowhere');
  assert.deepEqual(logo, { name: 'image001.png', type: 'image/png', content: PNG });
  assert.deepEqual(unnamed, { name: '', type: 'image/gif', content: Buffer.from('GIF89a') });
  assert.equal(none, null);
  assert.deepEqual(asked.filter((path) => path === '/messages/g1'), ['/messages/g1']);
});
