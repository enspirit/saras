// Blind copies, where they are written and read without a mailbox: no header of what leaves names them,
// the mailbox's own copy does, and each way of reading a message tells those it names.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { simpleParser } from 'mailparser';
import type { Email } from '../../src/domain/model/email.ts';
import { createGmailProvider } from '../../src/tooling/mail/gmail.ts';
import { gmailToEmail } from '../../src/tooling/mail/gmail/message.ts';
import { createGraphProvider } from '../../src/tooling/mail/graph.ts';
import { graphToEmail } from '../../src/tooling/mail/graph/message.ts';
import { parsedToEmail } from '../../src/tooling/mail/imap/message.ts';
import { buildRawReply } from '../../src/tooling/mail/mime.ts';
import { email as claire } from '../support/email-from-claire.ts';

const answered = { ...claire, id: 1, accountId: 1, folder: 'INBOX', providerId: '1:1', threadId: null, bodyHtml: '', attachments: [], bcc: [], status: 'todo', thread: 1, sent: false } as Email;
const reply = {
  account: { email: 'me@corp.example', display_name: 'Moi Test' },
  email: answered,
  to: ['claire@client.example'],
  cc: ['paul@client.example'],
  bcc: ['lea@corp.example', 'audit@corp.example'],
  html: '<p>Voici le devis.</p>',
  language: 'en',
  messageId: '<reply-1@corp.example>',
  files: [],
};
const headerOf = (raw: Buffer, name: string): string | undefined => raw.toString('latin1').match(new RegExp(`^${name}: (.*)$`, 'mi'))?.[1].trim();

test('what leaves names who it goes to and who is in copy, and nobody in blind copy', async () => {
  const raw = await buildRawReply(reply);
  assert.equal(headerOf(raw, 'To'), 'claire@client.example');
  assert.equal(headerOf(raw, 'Cc'), 'paul@client.example');
  assert.equal(headerOf(raw, 'Bcc'), undefined);
  assert.doesNotMatch(raw.toString('latin1'), /lea@corp\.example|audit@corp\.example/, 'nowhere in the message');
});

test('the copy the mailbox keeps, and the message a host reads the recipients in, name them', async () => {
  const raw = await buildRawReply(reply, { namingBcc: true });
  assert.equal(headerOf(raw, 'Bcc'), 'lea@corp.example, audit@corp.example');
  assert.equal(headerOf(raw, 'Message-ID'), '<reply-1@corp.example>', 'it is the same message, by its Message-ID');
});

test('a reply with no blind copy has no such header, whichever way it is built', async () => {
  assert.equal(headerOf(await buildRawReply({ ...reply, bcc: [] }, { namingBcc: true }), 'Bcc'), undefined);
});

const addressesOf = (list: { address: string }[]): string[] => list.map((a) => a.address);

test('a message read from a mailbox by its servers tells the blind copies it names, none when it names none', async () => {
  const kept = parsedToEmail(await simpleParser(await buildRawReply(reply, { namingBcc: true })), '1:7');
  assert.deepEqual(addressesOf(kept.bcc), ['lea@corp.example', 'audit@corp.example']);
  assert.deepEqual(parsedToEmail(await simpleParser(await buildRawReply(reply)), '1:8').bcc, []);
});

test('so does a message of Gmail, by its header', () => {
  const headers = [{ name: 'From', value: 'me@corp.example' }, { name: 'To', value: 'claire@client.example' }];
  const message = (more: { name: string; value: string }[]) => ({ id: 'g1', threadId: 't1', internalDate: '1795000000000', payload: { mimeType: 'text/plain', headers: [...headers, ...more], body: { data: '' } } });
  assert.deepEqual(addressesOf(gmailToEmail(message([{ name: 'Bcc', value: 'Léa <lea@corp.example>' }])).bcc), ['lea@corp.example']);
  assert.deepEqual(gmailToEmail(message([])).bcc, []);
});

test('and a message of Microsoft Graph, by its recipients', () => {
  const message = { id: 'm1', receivedDateTime: '2026-12-09T10:00:00Z', toRecipients: [{ emailAddress: { address: 'claire@client.example' } }] };
  assert.deepEqual(addressesOf(graphToEmail({ ...message, bccRecipients: [{ emailAddress: { name: 'Léa', address: 'Lea@corp.example' } }] }).bcc), ['lea@corp.example']);
  assert.deepEqual(graphToEmail(message).bcc, []);
});

/** A mail host that answers every call the same, and keeps what it was asked. */
function host(answer: unknown) {
  const asked: { path: string; body: Record<string, unknown> }[] = [];
  const fetchImpl: typeof fetch = async (url, init) => {
    asked.push({ path: new URL(String(url)).pathname, body: JSON.parse(String(init?.body || '{}')) });
    return new Response(JSON.stringify(answer), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  return { asked, access: { getAccessToken: async () => 'a-token', fetchImpl } };
}

test('Gmail is handed a message that names the blind copies: it reads who a message goes to in its headers', async () => {
  const { asked, access } = host({ id: 'g9' });
  await createGmailProvider(reply.account, access).send(reply);
  const raw = Buffer.from(String(asked[0]!.body.raw), 'base64url');
  assert.equal(headerOf(raw, 'Bcc'), 'lea@corp.example, audit@corp.example');
});

test('Microsoft Graph is given them as recipients of the draft it sends', async () => {
  const { asked, access } = host({ id: 'd1', body: { content: '<html><body></body></html>' } });
  await createGraphProvider(reply.account, access).send(reply);
  const patched = asked.find(({ body }) => 'toRecipients' in body)!.body;
  assert.deepEqual(patched.bccRecipients, [{ emailAddress: { address: 'lea@corp.example' } }, { emailAddress: { address: 'audit@corp.example' } }]);
  assert.deepEqual(patched.ccRecipients, [{ emailAddress: { address: 'paul@client.example' } }]);
});
