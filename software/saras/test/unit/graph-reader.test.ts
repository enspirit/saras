// The reading of a mailbox at Microsoft (decision 0061), against a stand-in of Microsoft Graph
// that counts what it is asked: what each step of the protocol costs, whatever the number of
// messages, and where the mark and the cursor stand afterwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Reader, Window } from '../../src/domain/model/mailbox.ts';
import { createGraphProvider } from '../../src/tooling/mail/graph.ts';
import { HostSaysWait } from '../../src/tooling/mail/wait.ts';
import { graphHost } from '../support/graph-host.ts';
import { received, sentIn } from '../support/mail-of-a-host.ts';
import type { Held } from '../support/mail-of-a-host.ts';

const HOUR = 3_600_000;
const window: Window = { since: new Date(Date.now() - 30 * 24 * HOUR), unreadOnly: false, sent: false };
const ago = (hours: number): string => new Date(Date.now() - hours * HOUR).toISOString();
/** `count` messages, a minute apart, the most recent `from` hours ago: `m0` is the most recent. */
const many = (count: number, from = 1): Held[] => Array.from({ length: count }, (_, i) => received(`m${i}`, from + i / 60));

/** A reading of the mailbox the host holds, and the host to ask what it cost. */
function mailboxOf(held: Held[]) {
  const host = graphHost(held);
  const asked: string[] = [];
  const fetchImpl: typeof host.fetch = (input, init) => (asked.push(decodeURIComponent(String(input)).replaceAll('+', ' ')), host.fetch(input, init));
  const provider = createGraphProvider({ email: 'me@corp.example', display_name: '' }, { getAccessToken: async () => 'access', fetchImpl });
  return { host, asked, read: <T>(fn: (reader: Reader) => Promise<T>): Promise<T> => provider.reading(fn) };
}

test('what entered a folder since its mark is one list, the oldest first, from four hours before the mark', async () => {
  const { host, read } = mailboxOf([received('new', 0.5), received('late', 3), received('old', 6)]);
  const listing = await read((reader) => reader.listSince('inbox', ago(1), window));
  assert.deepEqual(listing.ids, ['id-late', 'id-new']);
  assert.equal(listing.more, 0);
  assert.ok(Date.parse(listing.end!) > Date.now() - 5000, 'the mark is the moment the list was asked');
  assert.deepEqual(host.turn(), { calls: 1, lists: 1, read: 0, units: 0 });
});

test('a list asks for identifiers and what says a conversation, never for a body; unread only when the mailbox says so', async () => {
  const { asked, read } = mailboxOf([]);
  await read((reader) => reader.listSince('inbox', ago(1), { ...window, unreadOnly: true }));
  assert.match(asked[0]!, /\$select=id,internetMessageId,conversationId,receivedDateTime(&|$)/);
  assert.match(asked[0]!, /isRead eq false/);
  assert.match(asked[0]!, /\$top=500/);
});

test('more entered the folder than one list holds: the five hundred oldest, and the mark stands at the last of them', async () => {
  const held = many(620, 0.1);
  const { host, read } = mailboxOf(held);
  const listing = await read((reader) => reader.listSince('inbox', ago(40), window));
  assert.equal(listing.ids.length, 500);
  assert.equal(listing.ids[0], 'id-m619');
  assert.equal(listing.end, held[120]!.at.toISOString());
  assert.equal(listing.more, 1);
  assert.equal(host.turn().calls, 1);
});

test('what is behind a cursor is one list of five hundred, the most recent first, and the cursor stands under the last', async () => {
  const held = many(620);
  const { host, read } = mailboxOf(held);
  const first = await read((reader) => reader.listBefore('inbox', ago(0), window));
  assert.equal(first.ids.length, 500);
  assert.equal(first.ids[0], 'id-m0');
  assert.equal(first.end, held[499]!.at.toISOString());
  assert.equal(first.more, 1);
  const second = await read((reader) => reader.listBefore('inbox', first.end!, window));
  assert.equal(second.end, null);
  assert.equal(new Set([...first.ids, ...second.ids]).size, 620, 'every message is listed, none skipped between two pages');
  assert.deepEqual(host.turn(), { calls: 2, lists: 2, read: 0, units: 0 });
});

test('the folder of what was sent is asked by its well-known name, and the thread of a message is what its list said', async () => {
  const { host, read } = mailboxOf([sentIn('re', 'conversation-a', 1)]);
  const threads = await read(async (reader) => {
    const folder = (await reader.sentFolder())!;
    const { ids } = await reader.listBefore(folder, ago(0), { ...window, sent: true });
    return reader.threadsOf(folder, ids);
  });
  assert.deepEqual(threads, [{ providerId: 'id-re', messageId: '<re@corp.example>', threadId: 'conversation-a', refs: '', inReplyTo: '' }]);
  assert.equal(host.turn().calls, 2);
});

test('fifty messages are read whole in three batches of twenty at most', async () => {
  const { host, asked, read } = mailboxOf(many(50));
  const handed = await read((reader) => reader.read('inbox', many(50).map((m) => m.id)));
  assert.equal(handed.emails.length, 50);
  assert.equal(handed.wait, null);
  assert.equal(handed.emails[0]!.subject, 'm0');
  assert.deepEqual(host.turn(), { calls: 3, lists: 0, read: 50, units: 0 });
  assert.ok(asked.every((url) => url.endsWith('/$batch')));
});

test('no message to read is no call', async () => {
  const { host, read } = mailboxOf([]);
  assert.deepEqual(await read((reader) => reader.read('inbox', [])), { emails: [], wait: null, missed: 0 });
  assert.equal(host.turn().calls, 0);
});

test('Microsoft says stop within a batch: what it gave is handed over with the time it said, and no batch is sent after', async () => {
  const { host, read } = mailboxOf(many(50));
  host.allows(10);
  const handed = await read((reader) => reader.read('inbox', many(50).map((m) => m.id)));
  assert.equal(handed.emails.length, 10);
  const wait = handed.wait!.getTime() - Date.now();
  assert.ok(wait > 110_000 && wait <= 120_000, 'the two minutes of its Retry-After');
  assert.equal(host.turn().calls, 1);
});

test('Microsoft says stop to a list: the reading stops there, with the time it said', async () => {
  const refused = async (): Promise<Response> => new Response('{"error":{"code":"TooManyRequests"}}', { status: 429, headers: { 'retry-after': '90' } });
  const provider = createGraphProvider({ email: 'me@corp.example', display_name: '' }, { getAccessToken: async () => 'access', fetchImpl: refused });
  await assert.rejects(provider.reading((reader) => reader.listSince('inbox', ago(1), window)), (e: unknown) => e instanceof HostSaysWait && e.until.getTime() - Date.now() > 80_000);
});

test('the messages some emails answer are asked for by their conversation, in one page of the folder, within the days looked back', async () => {
  const { host, asked, read } = mailboxOf([sentIn('ours', 'conversation-a', 50), sentIn('other', 'conversation-b', 40), sentIn('too-old', 'conversation-c', 24 * 40)]);
  const named = { messages: ['<ours@corp.example>'], threads: ['conversation-a', 'conversation-c', "it's"] };
  const [ids, threads] = await read(async (reader) => {
    const found = await reader.listAnswered('sent-items-id', named, { ...window, sent: true });
    return [found, await reader.threadsOf('sent-items-id', found)];
  });
  assert.deepEqual(ids, ['id-ours']);
  assert.equal(threads[0]!.threadId, 'conversation-a', 'the page said its conversation');
  assert.match(asked[0]!, /\(conversationId eq 'conversation-a' or conversationId eq 'conversation-c' or conversationId eq 'it''s'\)/);
  assert.deepEqual(host.turn(), { calls: 1, lists: 1, read: 0, units: 0 });
  assert.deepEqual(await read((reader) => reader.listAnswered('sent-items-id', { messages: ['<x>'], threads: [] }, window)), [], 'no conversation named is no call');
  assert.equal(host.turn().calls, 0);
});

test('a burst of more than a page, before the mark, does not hold back what came after the mark', async () => {
  // Six hundred emails in the four hours before the mark, which is an hour ago, and one after it.
  const burst = Array.from({ length: 600 }, (_, i) => received(`b${i}`, 1.1 + (i * 3.7) / 600));
  const { read } = mailboxOf([...burst, received('new', 0.5)]);
  const listing = await read((reader) => reader.listSince('inbox', ago(1), window));
  assert.ok(listing.ids.includes('id-new'), 'the email after the mark is listed');
  assert.equal(listing.more, 0);
});
