// What a board highlights: what changed in each thread since a moment, and who sent the newest of ours
// (decision 0082); when the member last looked, theirs in each organisation (decision 0083); whose turn it
// is, a reply waiting or not; and what the process tells of a search, with the steps of the menu.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, join, signUp } from '../support/client.ts';
import { connectInbox, sayToReply } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const TOKEN = 'the-software-token-of-the-test-0123456789';

let stack: Stack;
const alice = createClient(() => stack.url);
const bruno = createClient(() => stack.url);
const software = createClient(() => stack.url);
let mailboxId: number;
let start: Date;

interface Line { id: number; emailId: number; subject: string; changes?: { theirs: number; ours: number; by: string | null } }

const threads = async (query = ''): Promise<Line[]> => (await alice('GET', `/threads?box=all${query}`)).body.threads;
const since = (moment: Date): string => `&changedSince=${encodeURIComponent(moment.toISOString())}`;
const fetched = (): Promise<unknown> => alice('POST', `/mailboxes/${mailboxId}/fetch`);

/** Our answer to an email, as a mail program sends it: from the mailbox's address, kept in its folder of what it sent. */
const answered = (to: string, id: string): string[] => [
  'From: "Moi Test" <me@corp.example>', 'To: claire@client.example', 'Subject: Re: the quote', `Message-ID: <${id}>`,
  `References: ${to}`, `In-Reply-To: ${to}`, `Date: ${new Date().toUTCString()}`, 'Content-Type: text/plain; charset=utf-8', '', 'Sent from elsewhere.',
];

before(async () => {
  stack = await startStack({ env: { SOFTWARE_TOKEN: TOKEN } });
  start = new Date(Date.now() - 1000);
  assert.equal((await signUp(alice, 'alice@acme.example', 'Acme')).status, 201);
  await join(alice, bruno, 'bruno@acme.example');
  mailboxId = await connectInbox(alice, stack.imapAccount, true);
});
after(() => stack.stop());

test('since a moment before anything came, every thread changed, by emails of theirs; since now, none did', async () => {
  const lines = await threads(since(new Date(0)));
  assert.ok(lines.length > 1 && lines.every((t) => t.changes && t.changes.theirs > 0 && t.changes.ours === 0 && t.changes.by === null));
  assert.ok((await threads(since(new Date(Date.now() + 60_000)))).every((t) => !t.changes));
});

test('our answer sent from saras is named by who sent it; a later one sent from elsewhere is named by nobody', async () => {
  await stack.db.run(`UPDATE users SET name = 'Alice' WHERE email = 'alice@acme.example'`);
  const [line] = await threads();
  await sayToReply(alice, line!.emailId);
  assert.equal((await alice('POST', `/emails/${line!.emailId}/send`, { html: '<p>Bien reçu.</p>', to: ['claire@client.example'], cc: [], bcc: [] })).status, 200);
  await stack.db.run(`UPDATE replies SET leaves_at = now() - interval '1 second' WHERE email_id = $1`, [line!.emailId]);
  assert.equal((await software('POST', '/software/deliver-replies', {}, { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` })).status, 200);
  const changed = async (): Promise<Line['changes']> => (await threads(since(start))).find((t) => t.id === line!.id)?.changes;
  assert.deepEqual([(await changed())?.ours, (await changed())?.by], [1, 'Alice']);
  const [received] = await stack.db.query<{ message_id: string }>('SELECT message_id FROM emails WHERE thread_ref = $1 AND NOT sent ORDER BY date DESC LIMIT 1', [line!.id]);
  await new Promise((resolve) => setTimeout(resolve, 1100));
  await stack.arrives('Sent', answered(`<${received!.message_id.replace(/^<|>$/g, '')}>`, 'elsewhere@corp.example'));
  await fetched();
  assert.deepEqual([(await changed())?.ours, (await changed())?.by], [2, null], 'the newest of ours left from elsewhere: nobody is named, not who sent the one before');
});

test('when the last visit of a member ended is told once they look again, in that organisation only', async () => {
  const look = async (): Promise<string | null> => (await bruno('PUT', '/me/look')).body.since;
  assert.equal(await look(), null, 'the first time, no visit ended');
  const first = await look();
  assert.ok(first && Date.parse(first) >= start.getTime(), 'then, when they looked before');
  assert.equal(await look(), first, 'and it stays, while they are there');
  assert.equal((await bruno('POST', '/organizations', { name: 'Other' })).status < 300, true);
  assert.equal(await look(), null, 'in another organisation, they never looked');
  const acme = (await bruno('GET', '/me')).body.organizations.find((o: { name: string }) => o.name === 'Acme').id;
  assert.equal((await bruno('PUT', '/me/organization', { id: acme })).status, 200);
  assert.equal(await look(), first, 'back in the first, it is still known there');
});

test('a board a member kept has a last visit of its own, the process and its steps share one', async () => {
  const look = async (asked: object = {}): Promise<{ since: string | null; process: string | null }> => (await bruno('PUT', '/me/look', asked)).body;
  const process = (await look()).since;
  assert.deepEqual(await look({ board: 7 }), { since: process, process }, 'a board never looked at goes by the process');
  const seen = await look({ board: 7, seen: true });
  assert.ok(seen.since && seen.since > process!, 'everything seen on the board: its last visit ends now');
  assert.equal(seen.process, process, 'and that of the process does not move');
  assert.deepEqual(await look({ board: 7 }), seen, 'it stays, while they are there');
  assert.equal((await look({ board: 8 })).since, process, 'another board is not told of it');
  // Bruno left the board three hours ago: what is kept says so.
  const ago = new Date(Date.now() - 3 * 3_600_000).toISOString();
  await stack.db.query(`UPDATE memberships SET looks_json = jsonb_set(looks_json::jsonb, '{7,at}', to_jsonb($1::text))::text WHERE looks_json LIKE '%"7"%'`, [ago]);
  assert.equal((await look({ board: 7 })).since, ago, 'back after a while away, the visit before ended when they last looked');
  assert.equal((await look()).since, process, 'and the process is as it was');
  assert.equal((await bruno('PUT', '/me/look', { board: 'x' })).status, 400, 'a board is named by its number');
});

test('the menu counts its steps since a moment of its own, when a board is read since another', async () => {
  const [long, now] = [new Date(start.getTime() - 86_400_000).toISOString(), new Date().toISOString()];
  const read = async (asked: object): Promise<Record<string, number> | undefined> => (await alice('POST', '/boards/process', { filter: {}, ...asked })).body.steps.changed;
  const total = (changed?: Record<string, number>): number => Object.values(changed ?? {}).reduce((sum, n) => sum + n, 0);
  assert.equal(total(await read({ changedSince: now })), 0, 'since now, nothing changed');
  assert.ok(total(await read({ changedSince: now, stepsChangedSince: long })) > 0, 'the steps are counted since their own moment');
  assert.ok(total(await read({ stepsChangedSince: long })) > 0, 'and when the board highlights nothing');
});

test('a list narrowed to whose turn it is: they wrote last, we did, a reply waits', async () => {
  const [all, theirs, ours] = [await threads(), await threads('&lastWord=theirs'), await threads('&lastWord=ours')];
  assert.equal(theirs.length + ours.length, all.length, 'every thread is one or the other');
  const waiting = theirs[0]!;
  assert.equal((await alice('POST', `/emails/${waiting.emailId}/save-as-draft`, { html: '<p>À suivre.</p>', to: [], cc: [], bcc: [] })).status, 200);
  assert.deepEqual((await threads('&drafting=true')).map((t) => t.id), [waiting.id]);
  assert.ok(!(await threads('&drafting=false')).some((t) => t.id === waiting.id));
});

test('the process searched tells only the threads holding every word, and the menu every step as it stands', async () => {
  const unfiltered = (await alice('POST', '/boards/process', { filter: {} })).body;
  const searched = (await alice('POST', '/boards/process', { filter: {}, search: 'zzz-nothing-holds-this' })).body;
  assert.deepEqual([searched.threads, Object.values(searched.counts).every((n) => n === 0)], [[], true]);
  assert.deepEqual(searched.steps.counts, unfiltered.steps.counts);
  assert.deepEqual(unfiltered.steps.counts, unfiltered.counts, 'unfiltered, the process counts what the menu says');
});

/** An email that starts a thread of its own, its Date header written by the sender's clock. */
const written = (id: string, date: Date, subject: string): string =>
  [`From: paul@autre.example`, 'To: me@corp.example', `Subject: ${subject}`, `Message-ID: <${id}>`, `Date: ${date.toUTCString()}`, 'Content-Type: text/plain; charset=utf-8', '', 'Bonjour.'].join('\r\n');

test('an email is dated when it came into the mailbox, whatever the clock of its sender said; a fetch tells when the oldest it brought came in', async () => {
  // A server dates a message to the second: the moment is the start of a second, after what earlier cases brought.
  await new Promise((resolve) => setTimeout(resolve, 1100));
  const moment = new Date(Math.floor(Date.now() / 1000) * 1000 - 1);
  const [late, ahead] = [new Date(Date.now() - 3 * 3_600_000), new Date(Date.now() + 86_400_000)];
  stack.placed('INBOX', [], new Date(), written('late@autre.example', late, 'Delivered late'));
  stack.placed('INBOX', [], new Date(), written('ahead@autre.example', ahead, 'Written ahead of the clock'));
  const told = (await alice('POST', `/mailboxes/${mailboxId}/fetch`)).body;
  assert.equal(told.fetched, 2);
  assert.ok(Date.parse(told.oldest) >= moment.getTime() - 1000, 'what it brought came in a moment ago');
  const changed = (await threads(since(moment))).filter((t) => t.changes).map((t) => t.subject).sort();
  assert.deepEqual(changed, ['Delivered late', 'Written ahead of the clock'], 'both came in since the moment');
  const later = new Date(Date.now() + 2000);
  await new Promise((resolve) => setTimeout(resolve, 2100));
  assert.deepEqual((await threads(since(later))).filter((t) => t.changes), [], 'and neither counts once that moment is past');
  assert.equal((await alice('POST', `/mailboxes/${mailboxId}/fetch`)).body.oldest, null, 'a fetch that brings nothing tells no time');
});

const makeBoard = async (name: string, filter: object): Promise<number> => (await alice('POST', '/boards', { name, shared: false, mode: 'list', filter })).body.id;
/** The boards alice sees, by their number, as asked. */
const boards = async (query = ''): Promise<Map<number, { count: number; changed?: number }>> => new Map((await alice('GET', `/boards${query}`)).body.map((b: { id: number }) => [b.id, b]));
const boardsSince = (moment: number): Promise<Map<number, { count: number; changed?: number }>> => boards(`?changedSince=${encodeURIComponent(new Date(moment).toISOString())}`);

test('the boards of the menu say how many of their threads changed: since a moment, or since the last visit to each', async () => {
  const [every, none, day] = [await makeBoard('Every', {}), await makeBoard('None', { keywords: 'nowhere-to-be-read' }), 86_400_000];
  assert.equal((await boards()).get(every)?.changed, undefined, 'nothing asked, nothing said');
  const long = await boardsSince(start.getTime() - day);
  assert.ok(long.get(every)!.count > 0 && long.get(every)!.changed === long.get(every)!.count, 'since before anything came, every thread changed');
  assert.equal(long.get(none)?.changed, 0, 'and none of a board that shows none');
  assert.equal((await boardsSince(Date.now() + day)).get(every)?.changed, 0, 'since a moment to come, none did');
  assert.equal((await alice('GET', '/boards?changedSince=yesterday')).status, 400, 'a moment is a date');
  assert.equal((await boards('?sinceVisit=true')).get(every)?.changed, undefined, 'since the last visit, before any ended: nothing said');
  await alice('PUT', '/me/look');
  await alice('PUT', '/me/look');
  assert.equal((await boards('?sinceVisit=true')).get(every)?.changed, 0, 'a board never looked at goes by the process, looked at just now');
  // Alice left the board of every thread a day ago, and nothing else.
  const left = JSON.stringify({ at: new Date(start.getTime() - day).toISOString(), since: null });
  await stack.db.query(`UPDATE memberships SET looks_json = jsonb_set(looks_json::jsonb, $1, $2::jsonb)::text WHERE looks_json <> '{}'`, [`{${every}}`, left]);
  const visited = await boards('?sinceVisit=true');
  assert.deepEqual([visited.get(every)?.changed, visited.get(none)?.changed], [visited.get(every)?.count, 0], 'each board since its own last visit');
});
