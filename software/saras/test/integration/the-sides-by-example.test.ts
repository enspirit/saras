// The sides, by example: the tables of doc/7-us-and-them.md are read from that document and each row is run against every way that is
// built, on the conditions of the central module (computations/sides.ts) and, for the way in use, on the lines a list shows. A way
// is right when every row of its column holds. Run alone with
//   node --test test/integration/the-sides-by-example.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { SIDES, WAYS, sidesBy } from '../../src/domain/emails/computations/sides.ts';
import type { WayOfTelling } from '../../src/domain/emails/computations/sides.ts';
import { threadSummaries } from '../../src/domain/emails/state/threads.ts';
import type { Actor } from '../../src/domain/world.ts';
import type { Db } from '../../src/tooling/db.ts';
import { testDatabase } from '../support/database.ts';

type Row = Record<string, string>;
const DOCUMENT = readFileSync(join(import.meta.dirname, '../../../../doc/7-us-and-them.md'), 'utf8');
const cellsOf = (line: string): string[] => line.split('|').slice(1, -1).map((cell) => cell.trim());

/** The rows of the tables the document marks as examples of a kind, each by the titles of its columns. */
function examples(kind: string): Row[] {
  return DOCUMENT.split(`<!-- examples: ${kind} -->\n`).slice(1).flatMap((after) => {
    const [titles, , ...lines] = after.split('\n\n')[0]!.split('\n');
    return lines.map((line) => Object.fromEntries(cellsOf(line).map((cell, i) => [cellsOf(titles!)[i]!, cell])));
  });
}

const EMAILS = examples('emails');
const THREADS = examples('threads');
const WHO: Record<string, string> = { Claire: 'claire@client.example', support: 'support@acme.example', Alice: 'alice@acme.example', Bob: 'bob@acme.example' };
const to = (names: string): string => JSON.stringify(names ? names.split(',').map((name) => ({ name: name.trim(), address: WHO[name.trim()] })) : []);

let held: Awaited<ReturnType<typeof testDatabase>>;
let db: Db;
let [organization, member, mailbox, count] = [0, 0, 0, 0];
const one = async (sql: string, params: unknown[]): Promise<number> => (await db.one<{ id: number }>(`${sql} RETURNING id`, params))!.id;

before(async () => {
  held = await testDatabase();
  db = held.db;
  organization = await one('INSERT INTO organizations (name) VALUES ($1)', ['Acme']);
  member = await one('INSERT INTO users (email, password_hash) VALUES ($1, $2)', ['alice@acme.example', '-']);
  const account = 'INSERT INTO accounts (org_id, user_id, kind, email, config_enc, shared) VALUES ($1, $2, $3, $4, $5, $6)';
  mailbox = await one(account, [organization, member, 'imap', WHO.support, '-', true]);
  await one(account, [organization, member, 'imap', WHO.Alice, '-', false]);
});
after(() => held.drop());

/** Keeps one email of an example in a thread: after `before`, which it answers; the copy of what was sent carries its Message-ID. */
async function keep(thread: number, example: Row, before?: { id: string; answers: string }): Promise<{ id: string; answers: string }> {
  const copy = example.Kept === 'received, as sent';
  const n = ++count;
  const said = { id: copy ? before!.id : `<m${n}@example>`, answers: copy ? before!.answers : (before?.id ?? '') };
  await db.run(
    `INSERT INTO emails (account_id, folder, provider_id, message_id, in_reply_to, from_name, from_addr, to_json, cc_json, subject, date, thread_ref, sent)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'An example', now() - make_interval(hours => $10), $11, $12)`,
    [mailbox, example.Kept === 'sent' ? 'sent' : 'INBOX', `p${n}`, said.id, said.answers, example.From, WHO[example.From!], to(example.To!), to(example.Copy!), 1000 - n, thread, example.Kept === 'sent'],
  );
  return said;
}

/** A thread of the shared mailbox that holds the emails named, in that order. */
async function threadOf(names: string[]): Promise<number> {
  const thread = await one('INSERT INTO threads (account_id, key) VALUES ($1, $2)', [mailbox, `t${count}-${names.length}`]);
  let before: { id: string; answers: string } | undefined;
  for (const name of names) {
    const example = EMAILS.find((email) => email.Example === name);
    assert.ok(example, `the document has an email named "${name}"`);
    before = await keep(thread, example, before);
  }
  return thread;
}

/** What a way says of the newest email of a thread, as the document writes it: its side, and what it counts as when internal. */
async function saidOfNewest(way: WayOfTelling, thread: number): Promise<{ cell: string; ours: boolean; last: boolean }> {
  const sides = sidesBy(way);
  const told = await db.one<{ side: string; ours: boolean; last: boolean }>(
    `SELECT ${sides.side('e')} AS side, ${sides.ours('e')} AS ours, ${sides.lastIsOurs} AS last FROM emails e WHERE e.thread_ref = $2 AND $1::int > 0 ORDER BY e.date DESC, e.id DESC LIMIT 1`,
    [organization, thread],
  );
  return { cell: told!.side === 'internal' ? `internal, ${told!.ours ? 'ours' : 'theirs'}` : told!.side, ours: told!.ours, last: told!.last };
}

/** The emails a thread needs for the one named to be its newest: the copy to ourselves follows what was sent. */
const leadingTo = (example: Row): string[] => (example.Kept === 'received, as sent' ? ['We write to the customer', example.Example!] : [example.Example!]);

test('the document holds the examples, and a column for every way that is built', () => {
  assert.ok(EMAILS.length >= 8 && THREADS.length >= 10, `${EMAILS.length} emails and ${THREADS.length} threads`);
  for (const way of WAYS) assert.ok(way.name in EMAILS[0]! && way.name in THREADS[0]!, `the way ${way.name} has its column`);
  assert.ok(WAYS.includes(SIDES.way), 'the way in use is one of them');
});

for (const way of WAYS) {
  test(`the side of an email, by the way ${way.name}`, async () => {
    for (const example of EMAILS) {
      const said = await saidOfNewest(way, await threadOf(leadingTo(example)));
      assert.equal(said.cell, example[way.name], example.Example);
      assert.equal(said.ours, said.cell === 'us' || said.cell.endsWith('ours'), `${example.Example}: ours is us, or internal and counted as ours`);
    }
  });

  test(`who wrote last in a thread, by the way ${way.name}`, async () => {
    for (const example of THREADS) {
      const said = await saidOfNewest(way, await threadOf(example['The thread holds']!.split(';').map((name) => name.trim())));
      assert.equal(said.last ? 'We' : 'They', example[way.name], example['The thread holds']);
    }
  });
}

test('a list says of each thread what the document says, by the way in use: the name on its card, who wrote last, and its date', async () => {
  const actor = { member: { id: member }, organization: { id: organization } } as Actor;
  for (const example of THREADS) {
    const thread = await threadOf(example['The thread holds']!.split(';').map((name) => name.trim()));
    const [line] = await threadSummaries(db, actor, { sql: ['e.thread_ref = $3'], params: [thread] });
    const names = line!.firstIsOurs ? `To ${line!.firstTo[0]!.name}` : line!.fromName;
    assert.deepEqual([names, line!.lastIsOurs ? 'We' : 'They'], [example['Card names'], example[SIDES.way.name]], example['The thread holds']);
    if (!line!.lastIsOurs) assert.equal(line!.date, line!.lastDate, `${example['The thread holds']}: dated from its newest email, which is theirs`);
  }
});
