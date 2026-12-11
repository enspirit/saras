// The reading of a mailbox reached by its servers (decision 0061), against the IMAP server of the
// tests behind a relay that counts: what each step of the protocol asks, whatever the number of
// messages, on one connection, and where the mark and the cursor stand afterwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Reader, Window } from '../../src/domain/model/mailbox.ts';
import { createImapProvider } from '../../src/tooling/mail/imap.ts';
import { countedImap } from '../support/counted-imap.ts';
import { startMailbox } from '../support/mailbox.ts';
import type { Messages } from '../support/mailbox.ts';

const HOUR = 3_600_000;
const window: Window = { since: new Date(Date.now() - 30 * 24 * HOUR), unreadOnly: false, sent: false };

const message = (subject: string, more: { flags?: string[]; daysAgo?: number; inReplyTo?: string } = {}): Messages[number] => ({
  raw: [`From: "Hugo Petit" <hugo@client.example>`, 'To: me@corp.example', `Subject: ${subject}`, `Message-ID: <${subject}@client.example>`, ...(more.inReplyTo ? [`In-Reply-To: ${more.inReplyTo}`] : []), '', `Bonjour, ${subject}.`].join('\r\n'),
  flags: more.flags ?? [],
  internaldate: new Date(Date.now() - (more.daysAgo ?? 0) * 24 * HOUR),
});
const many = (count: number): Messages => Array.from({ length: count }, (_, i) => message(`m${i + 1}`));

/** A mailbox holding these messages, UID 1 the first; a reading of it, and what its server was asked. */
async function mailboxOf(inbox: Messages, folders: Record<string, Messages> = {}) {
  const { imap, smtp, imapAccount: at } = await startMailbox(inbox, folders);
  // Neither server keeps the tests from ending.
  for (const server of [imap.server, smtp.server]) server.unref();
  const relay = await countedImap(at.imapPort);
  const server = (port: number) => ({ host: '127.0.0.1', port, secure: false, user: at.username, pass: at.password });
  const provider = createImapProvider({ email: at.email, display_name: '' }, { imap: server(relay.port), smtp: server(at.smtpPort) });
  return { imap, relay, read: <T>(fn: (reader: Reader) => Promise<T>): Promise<T> => provider.reading(fn) };
}

test('the top of a folder is its last UID, said without a list', async () => {
  const { relay, read } = await mailboxOf(many(3));
  assert.equal(await read((reader) => reader.top('INBOX')), '1:3');
  assert.deepEqual(relay.turn(), { connections: 1, searches: 0, fetches: 0 });
});

test('what entered a folder above its mark is one search, the oldest first, and the mark stands at its last UID', async () => {
  const { relay, read } = await mailboxOf(many(5));
  const listing = await read((reader) => reader.listSince('INBOX', '1:3', window));
  assert.deepEqual(listing, { ids: ['1:4', '1:5'], end: '1:5', more: 0 });
  assert.deepEqual(relay.turn(), { connections: 1, searches: 1, fetches: 0 });
});

test('nothing entered the folder: nothing is listed, not even its last message, and the mark stays', async () => {
  const { read } = await mailboxOf(many(5));
  assert.deepEqual(await read((reader) => reader.listSince('INBOX', '1:5', window)), { ids: [], end: '1:5', more: 0 });
});

test('a message put late into the folder gets a UID above the mark, whatever its date', async () => {
  const { imap, read } = await mailboxOf(many(2));
  imap.appendMessage('INBOX', [], new Date(Date.now() - 3 * 24 * HOUR), message('moved').raw);
  const listing = await read((reader) => reader.listSince('INBOX', '1:2', window));
  assert.deepEqual(listing.ids, ['1:3']);
});

test('a mark of another UID validity has no end: the folder is not the one it was, and is read from its top', async () => {
  const { read } = await mailboxOf(many(5));
  const listing = await read((reader) => reader.listSince('INBOX', '7:3', window));
  assert.deepEqual(listing, { ids: [], end: null, more: 0 });
  const behind = await read((reader) => reader.listBefore('INBOX', '7:3', window));
  assert.deepEqual(behind.ids, ['1:5', '1:4', '1:3', '1:2', '1:1']);
});

test('what is behind a cursor is one search, the most recent first, with nothing left behind once it holds in a list', async () => {
  const { relay, read } = await mailboxOf(many(5));
  const listing = await read((reader) => reader.listBefore('INBOX', '1:3', window));
  assert.deepEqual(listing, { ids: ['1:3', '1:2', '1:1'], end: null, more: 0 });
  assert.deepEqual(relay.turn(), { connections: 1, searches: 1, fetches: 0 });
});

test('more is behind a cursor than a list holds: the five hundred most recent, and the cursor stands under the last', async () => {
  const { read } = await mailboxOf(many(620));
  const listing = await read((reader) => reader.listBefore('INBOX', '1:620', window));
  assert.equal(listing.ids.length, 500);
  assert.deepEqual([listing.ids[0], listing.ids.at(-1), listing.end, listing.more], ['1:620', '1:121', '1:120', 120]);
});

test('no further back than the days the mailbox looks back, and only what is unread when it says so', async () => {
  const { read } = await mailboxOf([message('old', { daysAgo: 40 }), message('read', { flags: ['\\Seen'] }), message('unread')]);
  const [all, unread] = await read(async (reader) => [await reader.listBefore('INBOX', '1:3', window), await reader.listBefore('INBOX', '1:3', { ...window, unreadOnly: true })]);
  assert.deepEqual(all.ids, ['1:3', '1:2']);
  assert.deepEqual(unread.ids, ['1:3']);
});

test('fifty messages are read in two FETCH, their structure then the messages, and what says their thread in one other', async () => {
  const { relay, read } = await mailboxOf([message('first'), ...many(49).map((_, i) => message(`re${i}`, { inReplyTo: '<first@client.example>' }))]);
  const ids = Array.from({ length: 50 }, (_, i) => `1:${i + 1}`);
  const [handed, threads] = await read(async (reader) => [await reader.read('INBOX', ids), await reader.threadsOf('INBOX', ids)]);
  assert.equal(handed.emails.length, 50);
  assert.equal(handed.wait, null);
  assert.deepEqual([handed.emails[1]!.subject, handed.emails[1]!.providerId], ['re0', '1:2']);
  assert.deepEqual([threads.length, threads[1]!.inReplyTo], [50, '<first@client.example>']);
  assert.deepEqual(relay.turn(), { connections: 1, searches: 0, fetches: 3 });
});

test('no message to read is no command, and both folders are read on one connection', async () => {
  const { relay, read } = await mailboxOf(many(2), { Archive: many(1) });
  const sent = await read(async (reader) => {
    assert.deepEqual(await reader.read('INBOX', []), { emails: [], wait: null });
    await reader.listSince('INBOX', '1:0', window);
    const folder = (await reader.sentFolder())!;
    await reader.listSince(folder, '1:0', { ...window, sent: true });
    return folder;
  });
  assert.equal(sent, 'Sent');
  assert.deepEqual(relay.turn(), { connections: 1, searches: 2, fetches: 0 });
});

test('the messages some emails answer are asked for by their Message-ID, in one search of their header', async () => {
  const sent = await mailboxOf(many(1), {});
  for (const subject of ['ours', 'other', 'second']) sent.imap.appendMessage('Sent', [], new Date(), message(subject).raw);
  const named = (...subjects: string[]) => ({ messages: subjects.map((subject) => `<${subject}@client.example>`), threads: [] });
  const [two, one, none] = await sent.read(async (reader) => [
    await reader.listAnswered('Sent', named('ours', 'second', 'unknown'), window),
    await reader.listAnswered('Sent', named('other'), window),
    await reader.listAnswered('Sent', named(), window),
  ]);
  assert.deepEqual([two, one, none], [['1:1', '1:3'], ['1:2'], []]);
  assert.deepEqual(sent.relay.turn(), { connections: 1, searches: 2, fetches: 0 }, 'one search a question, and none where nothing is named');
});
