// A mailbox is fetched in turns (decision 0061): the fifty most recent emails when it is connected,
// the rest fifty at a time, then what is new since its mark, the oldest first. Held here for the
// three kinds of mailbox, turn after turn, with what each turn asks of its host and of the
// database: no call and no statement per email, and no more of a host than it allows.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { mailboxInTurns } from '../support/fetched-in-turns.ts';
import type { Kind, Turn } from '../support/fetched-in-turns.ts';
import { received, sentIn } from '../support/mail-of-a-host.ts';
import type { Held } from '../support/mail-of-a-host.ts';

const numbered = (prefix: string, n: number): string => `${prefix}${String(n).padStart(3, '0')}`;

/** 120 emails of the last five days, the most recent first, and five that are older than the seven days the mailbox looks back. */
const RECEIVED = Array.from({ length: 120 }, (_, i) => received(numbered('m', i + 1), i + 1));
const TOO_OLD = Array.from({ length: 5 }, (_, i) => received(numbered('old', i + 1), 200 + i));
/** What the mailbox sent: thirty messages to people saras knows nothing of, one that answers the oldest email of the window, and one it wrote first. */
const SENT = [
  ...Array.from({ length: 30 }, (_, i) => sentIn(numbered('elsewhere', i + 1), `thread-elsewhere-${i}`, 10 + i)),
  sentIn('re-m120', 'thread-m120', 100, { inReplyTo: '<m120@client.example>' }),
  sentIn('we-wrote-first', 'thread-first', 150),
];
/** They answer what the mailbox wrote first, and two emails arrive beside it. */
const ARRIVING = [received('new-1', 0.5), received('new-2', 0.4), received('their-answer', 0.3, { thread: 'thread-first', inReplyTo: '<we-wrote-first@corp.example>' })];
/** A burst: 120 emails at once, each a second after the other, the oldest first. */
const burst = (): Held[] => Array.from({ length: 120 }, (_, i) => ({ ...received(numbered('burst', i + 1), 0), at: new Date(Date.now() - (120 - i) * 1000) }));

/** The most statements a fetch runs, whatever the number of emails it brings: fifty emails kept one by one would be 150. One of them reads the sorting lines, where a thread starts (decision 0071);
 * two more read and move the conversations someone wrote in again from another client, the Sent folder included (decision 0126); and one a folder waits for whoever merges conversations of the mailbox (decision 0157). */
const STATEMENTS = 21;

/**
 * What each turn asks of its host, by kind of mailbox: [calls, units]. A call is a SEARCH or a FETCH over IMAP, where the messages of a list are read in two (their structure, then what is read of them), a request at Google
 * and at Microsoft, where fifty messages are three batches of twenty. The units are Google's, which allows a mailbox 6,000 a minute:
 * a list is 5 and a message whole 60, so that a fetch, a minute apart from the next, never takes more than 3,000 and its lists.
 */
const SPENT: Record<Kind, Record<string, [number, number]>> = {
  imap: { first: [3, 0], second: [5, 0], third: [9, 0], answer: [8, 0], 'burst of 50': [4, 0], 'burst of 20': [4, 0], 'from the top': [5, 0], 'hour later': [2, 0] },
  google: { first: [2, 3_005], second: [4, 3_015], third: [6, 1_280], answer: [5, 255], 'burst of 50': [3, 3_010], 'burst of 20': [3, 1_210], 'from the top': [5, 80], 'hour later': [4, 20] },
  microsoft: { first: [5, 0], second: [7, 0], third: [7, 0], answer: [6, 0], 'burst of 50': [6, 0], 'burst of 20': [4, 0], 'from the top': [6, 0], 'hour later': [5, 0] },
};

/** A mailbox of a kind, being fetched, and what a turn of it is held to. */
interface Fetched {
  kind: Kind;
  box: Awaited<ReturnType<typeof mailboxInTurns>>;
  within: (turn: Turn, what: string) => void;
}

const told = ({ result }: Turn): unknown[] => [result.fetched, result.toCome, result.error?.code ?? null];

const withinOf = (kind: Kind) => ({ host, statements }: Turn, what: string): void => {
  assert.deepEqual([host.calls, host.units], SPENT[kind][what], `the ${what} turn: calls to the host, and units`);
  assert.ok(host.units <= 3_100, `the ${what} turn: ${host.units} units is more than half of what Google allows a minute`);
  assert.ok(statements <= STATEMENTS, `the ${what} turn: ${statements} statements`);
};

const ALL: Kind[] = ['imap', 'google', 'microsoft'];
/** An IMAP server counts nothing, and never says stop. */
const HOSTS_THAT_COUNT: Kind[] = ['google', 'microsoft'];

/** The turns of a mailbox, in the order they are taken: each starts from what the one before left. */
const TURNS: { name: string; kinds: Kind[]; run: (fetched: Fetched) => Promise<void> }[] = [];
const turn = (name: string, kinds: Kind[], run: (fetched: Fetched) => Promise<void>): void => void TURNS.push({ name, kinds, run });

turn('connected, it brings its fifty most recent emails, and says how many are left', ALL, async ({ box, within }) => {
  const first = await box.fetch();
  assert.deepEqual(told(first), [50, 70, null]);
  assert.deepEqual(await box.received(), RECEIVED.slice(0, 50).map((m) => m.subject));
  within(first, 'first');
  assert.ok((await box.mailbox()).fetch_after!.getTime() > Date.now() + 50_000, 'its host is not to be asked for a minute');
});

turn('the clock leaves it alone until the minute has passed, then brings fifty more', ALL, async ({ box, within }) => {
  for (const look of ['syncLeft', 'syncAll'] as const) assert.equal((await box.clock(look)).host.calls, 0, `${look} asked the host before its time`);
  await box.later();
  const second = await box.clock('syncLeft');
  assert.deepEqual(await box.received(), RECEIVED.slice(0, 100).map((m) => m.subject));
  within(second, 'second');
});

turn('the last turn brings what is left, nothing older than the days it looks back, then what the mailbox sent in a thread kept', ALL, async ({ box, within }) => {
  await box.later();
  const third = await box.fetch();
  assert.deepEqual(told(third), [20, 0, null]);
  assert.deepEqual(await box.received(), RECEIVED.map((m) => m.subject));
  assert.deepEqual(await box.sent(), ['re-m120'], 'of thirty-two messages sent, the one that joins a thread kept');
  within(third, 'third');
  assert.equal((await box.mailbox()).fetch_after, null, 'nothing is left: its host may be asked at once');
});

turn('nothing arrived: a fetch lists both folders from their mark, reads nothing, and a look of the clock for what is left asks nothing', ALL, async ({ box }) => {
  const idle = await box.fetch();
  assert.deepEqual(told(idle), [0, 0, null]);
  assert.deepEqual([idle.host.lists, idle.host.read], [2, 0], 'one list a folder, and no message read');
  assert.equal((await box.clock('syncLeft')).host.calls, 0);
});

turn('an answer arrives to what the mailbox wrote first: its own message, passed by the mark, joins the thread', ALL, async ({ box, within }) => {
  box.holds(...ARRIVING);
  const turn = await box.fetch();
  assert.deepEqual(told(turn), [3, 0, null]);
  assert.deepEqual((await box.received()).slice(0, 3), ['their-answer', 'new-2', 'new-1']);
  assert.deepEqual((await box.sent()).sort(), ['re-m120', 'we-wrote-first']);
  within(turn, 'answer');
});

turn('a burst of 120 comes the oldest first, fifty a turn, none skipped and none twice', ALL, async ({ box, within }) => {
  const arriving = burst();
  box.holds(...arriving);
  const turns = [await box.fetch(), await box.later().then(() => box.fetch()), await box.later().then(() => box.fetch())];
  assert.deepEqual(turns.map(told), [[50, 70, null], [50, 20, null], [20, 0, null]]);
  turns.forEach((turn, i) => within(turn, i < 2 ? 'burst of 50' : 'burst of 20'));
  assert.equal(turns[2]!.statements, turns[1]!.statements, 'as many statements for twenty emails as for fifty');
  assert.deepEqual((await box.received()).slice(0, 120), arriving.map((m) => m.subject).reverse());
  assert.equal((await box.received()).length, 120 + 3 + 120);
});

turn('an email that enters the folder late, with its old date: a UID sees it at once; a time for a mark does not, a member who asks reads no more than the clock, and one who asks from the top finds it', ALL, async ({ kind, box, within }) => {
  box.holds(received('moved-in-late', 30));
  const exact = kind === 'imap';
  assert.deepEqual(told(await box.fetch()), [exact ? 1 : 0, 0, null], 'over IMAP it is above the mark; at a host its date is under it');
  const whole = await box.wholeAt();
  const asked = await box.fetch('member');
  assert.deepEqual(told(asked), [0, 0, null]);
  assert.deepEqual([asked.host.lists, asked.host.read], [2, 0], 'asked by a member, one list a folder from its mark, as any fetch');
  assert.deepEqual(await box.wholeAt(), whole, 'no folder is read again from its top because a member asked');
  assert.equal((await box.received()).includes('moved-in-late'), exact);
  const top = await box.fetch('top');
  assert.deepEqual(told(top), [exact ? 0 : 1, 0, null], 'asked from the top, the folders are read again from their top');
  assert.ok((await box.wholeAt()).every((at, i) => at > whole[i]!) && (await box.received()).includes('moved-in-late'));
  within(top, 'from the top');
});

turn('an hour later, the folders of a mailbox whose mark is a time are read again from their top, at the cost of a list; those of one counted by UID are not before a day', ALL, async ({ kind, box, within }) => {
  await box.anHourLater();
  const before = await box.wholeAt();
  const hourly = await box.fetch();
  const exact = kind === 'imap';
  assert.deepEqual(told(hourly), [0, 0, null]);
  const again = (await box.wholeAt()).map((at, i) => at > before[i]!);
  assert.deepEqual(again, exact ? [false, false] : [true, true]);
  assert.equal(hourly.host.read, 0, 'everything is kept: no message is read');
  within(hourly, 'hour later');
});

turn('a host that says stop is obeyed: what it gave is kept, it is left alone until the time it said, and the rest comes then', HOSTS_THAT_COUNT, async ({ kind, box }) => {
  box.holds(...Array.from({ length: 60 }, (_, i) => received(numbered('late', i + 1), 0)));
  // Thirty messages and no more: at Google, the list and thirty messages whole, in units.
  box.allows(kind === 'google' ? 5 + 30 * 60 : 30);
  const stopped = await box.fetch();
  assert.deepEqual(told(stopped), [30, 30, 'sync.hostAsksToWait']);
  assert.equal(stopped.host.calls, kind === 'google' ? 2 : 3, 'the list, and the batches up to the one that was refused');
  const wait = (await box.mailbox()).fetch_after!.getTime() - Date.now();
  assert.ok(wait > 100_000 && wait <= 120_000, 'until the time the host said: two minutes');
  for (const asked of [false, true]) {
    const held = await box.fetch(asked ? 'member' : 'software');
    assert.deepEqual([...told(held), held.host.calls], [0, 0, 'sync.hostAsksToWait', 0], asked ? 'a member is held too' : 'the software is held');
  }
  box.allows(Infinity);
  await box.later();
  assert.deepEqual(told(await box.fetch()), [30, 0, null]);
  assert.equal((await box.received()).filter((subject) => subject.startsWith('late')).length, 60);
});

for (const kind of ALL) {
  describe(`a mailbox ${kind === 'imap' ? 'reached by its servers' : `at ${kind}`} is fetched in turns`, () => {
    const fetched = { kind, within: withinOf(kind) } as Fetched;
    before(async () => {
      fetched.box = await mailboxInTurns(kind, [...TOO_OLD, ...[...RECEIVED].reverse(), ...SENT]);
    });
    after(() => fetched.box.stop());
    for (const { name, kinds, run } of TURNS) test(name, { skip: !kinds.includes(kind) }, () => run(fetched));
  });
}
