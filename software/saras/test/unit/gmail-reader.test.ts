// The reading of a mailbox at Google (decision 0061), against a stand-in of the Gmail API that
// counts what it is asked in Google's quota units: what each step of the protocol costs, whatever
// the number of messages, and where the mark and the cursor stand afterwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Reader, Window } from '../../src/domain/model/mailbox.ts';
import { createGmailProvider } from '../../src/tooling/mail/gmail.ts';
import { HostSaysWait } from '../../src/tooling/mail/wait.ts';
import { gmailHost } from '../support/gmail-host.ts';
import { received, sentIn } from '../support/mail-of-a-host.ts';
import type { Held } from '../support/mail-of-a-host.ts';

const HOUR = 3_600_000;
const window: Window = { since: new Date(Date.now() - 30 * 24 * HOUR), unreadOnly: false, sent: false };
const ago = (hours: number): string => new Date(Date.now() - hours * HOUR).toISOString();
/** `count` messages, a minute apart, the most recent `from` hours ago: `m0` is the most recent. */
const many = (count: number, from = 1): Held[] => Array.from({ length: count }, (_, i) => received(`m${i}`, from + i / 60));

/** A reading of the mailbox the host holds, and the host to ask what it cost. */
function mailboxOf(held: Held[]) {
  const host = gmailHost(held);
  const asked: string[] = [];
  const fetchImpl: typeof host.fetch = (input, init) => (asked.push(decodeURIComponent(String(input))), host.fetch(input, init));
  const provider = createGmailProvider({ email: 'me@corp.example', display_name: '' }, { getAccessToken: async () => 'access', fetchImpl });
  return { host, asked, read: <T>(fn: (reader: Reader) => Promise<T>): Promise<T> => provider.reading(fn) };
}

test('what entered a label since its mark is one list, the oldest first, from four hours before the mark', async () => {
  const { host, read } = mailboxOf([received('new', 0.5), received('late', 3), received('old', 6)]);
  const listing = await read((reader) => reader.listSince('INBOX', ago(1), window));
  assert.deepEqual(listing.ids, ['id-late', 'id-new']);
  assert.equal(listing.more, 0);
  assert.ok(Date.parse(listing.end!) > Date.now() - 5000, 'the mark is the moment the list was asked');
  assert.deepEqual(host.turn(), { calls: 1, lists: 1, read: 0, units: 5 });
});

test('a mark is never read further back than the days the mailbox looks back', async () => {
  const { asked, read } = mailboxOf([]);
  const since = new Date(Date.now() - HOUR);
  await read((reader) => reader.listSince('INBOX', ago(2), { ...window, since }));
  assert.match(asked[0]!, new RegExp(`after:${Math.floor(since.getTime() / 1000)}\\b`));
});

test('what arrived is asked unread only when the mailbox says so; what it sent, as it is', async () => {
  const { asked, read } = mailboxOf([]);
  await read(async (reader) => {
    await reader.listSince('INBOX', ago(1), { ...window, unreadOnly: true });
    await reader.listSince('SENT', ago(1), { ...window, sent: true });
  });
  assert.match(asked[0]!, /labelIds=INBOX.* is:unread/);
  assert.match(asked[1]!, /labelIds=SENT/);
  assert.doesNotMatch(asked[1]!, /is:unread/);
});

test('what the mailbox own address wrote to it arrived as any email: an application sending in its name is listed, forward and backward', async () => {
  const { read } = mailboxOf([received('odoo', 0.5, { fromMe: true }), received('client', 1)]);
  const forward = await read((reader) => reader.listSince('INBOX', ago(1), window));
  const backward = await read((reader) => reader.listBefore('INBOX', ago(0), window));
  assert.deepEqual(forward.ids, ['id-client', 'id-odoo']);
  assert.deepEqual(backward.ids, ['id-odoo', 'id-client']);
});

test('too much entered the label to list it from its mark: four lists, and the label is to be read from its top', async () => {
  const { host, read } = mailboxOf(many(2100, 0.1));
  const listing = await read((reader) => reader.listSince('INBOX', ago(40), window));
  assert.deepEqual(listing, { ids: [], end: null, more: 0, over: true });
  assert.deepEqual(host.turn(), { calls: 4, lists: 4, read: 0, units: 20 });
});

test('what is behind a cursor is one list of five hundred, the most recent first, and one light read to say where the cursor stands', async () => {
  const held = many(620);
  const { host, read } = mailboxOf(held);
  const first = await read((reader) => reader.listBefore('INBOX', ago(0), window));
  assert.equal(first.ids.length, 500);
  assert.equal(first.ids[0], 'id-m0');
  assert.equal(first.more, 120);
  assert.ok(Date.parse(first.end!) <= held[499]!.at.getTime(), 'the cursor stands at the last message listed, or before');
  assert.deepEqual(host.turn(), { calls: 2, lists: 1, read: 0, units: 25 });

  const second = await read((reader) => reader.listBefore('INBOX', first.end!, window));
  assert.equal(second.end, null);
  assert.equal(second.more, 0);
  assert.deepEqual(new Set([...first.ids, ...second.ids]).size, 620, 'every message is listed, none skipped between two pages');
  assert.deepEqual(host.turn(), { calls: 1, lists: 1, read: 0, units: 5 });
});

test('a cursor moves back even when a full page was received within one second', async () => {
  const at = new Date(Date.now() - HOUR);
  const { read } = mailboxOf(Array.from({ length: 501 }, (_, i) => received(`s${i}`, 1, { at })));
  const listing = await read((reader) => reader.listBefore('INBOX', at.toISOString(), window));
  assert.ok(Date.parse(listing.end!) <= at.getTime() - 1000);
});

test('the thread of a message is what its list said: nothing more is asked to know it', async () => {
  const { host, read } = mailboxOf([sentIn('re', 'thread-a', 1)]);
  const threads = await read(async (reader) => {
    const { ids } = await reader.listBefore('SENT', ago(0), { ...window, sent: true });
    return reader.threadsOf('SENT', ids);
  });
  assert.deepEqual(threads, [{ providerId: 'id-re', messageId: null, threadId: 'thread-a', refs: '', inReplyTo: '' }]);
  assert.equal(host.turn().calls, 1);
});

test('fifty messages are read whole in one batch, which Google counts as fifty calls', async () => {
  const { host, read } = mailboxOf(many(50));
  const handed = await read((reader) => reader.read('INBOX', many(50).map((m) => m.id)));
  assert.equal(handed.emails.length, 50);
  assert.equal(handed.wait, null);
  assert.equal(handed.emails[0]!.subject, 'm0');
  assert.deepEqual(host.turn(), { calls: 1, lists: 0, read: 50, units: 3000 });
});

test('no message to read is no call', async () => {
  const { host, read } = mailboxOf([]);
  assert.deepEqual(await read((reader) => reader.read('INBOX', [])), { emails: [], wait: null });
  assert.equal(host.turn().calls, 0);
});

test('Google says stop within a batch: what it gave is handed over, with the time it said', async () => {
  const { host, read } = mailboxOf(many(50));
  host.allows(60 * 20);
  const handed = await read((reader) => reader.read('INBOX', many(50).map((m) => m.id)));
  assert.equal(handed.emails.length, 20);
  const wait = handed.wait!.getTime() - Date.now();
  assert.ok(wait > 110_000 && wait <= 120_000, 'the two minutes of its Retry-After');
});

test('Google says stop to a list: the reading stops there, with the time it said', async () => {
  const host = gmailHost([]);
  const refused: typeof host.fetch = async () => new Response('{"error":{"code":429}}', { status: 429, headers: { 'retry-after': '90' } });
  const provider = createGmailProvider({ email: 'me@corp.example', display_name: '' }, { getAccessToken: async () => 'access', fetchImpl: refused });
  await assert.rejects(provider.reading((reader) => reader.listSince('INBOX', ago(1), window)), (e: unknown) => e instanceof HostSaysWait && e.until.getTime() - Date.now() > 80_000);
});

test('the messages some emails answer are asked for by their Message-ID, in one list of the label, within the days looked back', async () => {
  const { host, asked, read } = mailboxOf([sentIn('ours', 'thread-a', 50), sentIn('other', 'thread-b', 40), sentIn('too-old', 'thread-c', 24 * 40)]);
  const named = { messages: ['<ours@corp.example>', '<too-old@corp.example>', '<theirs@client.example>'], threads: ['thread-a'] };
  const [ids, threads] = await read(async (reader) => {
    const found = await reader.listAnswered('SENT', named, { ...window, sent: true });
    return [found, await reader.threadsOf('SENT', found)];
  });
  assert.deepEqual(ids, ['id-ours']);
  assert.equal(threads[0]!.threadId, 'thread-a', 'the list said its thread');
  assert.match(asked[0]!, /labelIds=SENT.*\{rfc822msgid:<ours@corp\.example> rfc822msgid:<too-old@corp\.example> rfc822msgid:<theirs@client\.example>\}/);
  assert.deepEqual(host.turn(), { calls: 1, lists: 1, read: 0, units: 5 });
  assert.deepEqual(await read((reader) => reader.listAnswered('SENT', { messages: [], threads: [] }, window)), [], 'nothing named is no call');
  assert.equal(host.turn().calls, 0);
});
