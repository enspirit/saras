// State: the threads merged into another (decision 0157). A thread that took others holds their emails, each of which says which
// thread it came with; those threads are kept, with no email, as they stood, to be what they were once they are separated. One level
// only: a thread that took others is separated from them before another takes it, and they are all taken by that one.
import type { Sql } from '../../../tooling/db.ts';
import type { ValueOfEmail } from '../../../../shared/attribute.ts';
import type { Actor } from '../../world.ts';
import { linesTogether, valuesApart, valuesTogether } from '../../sorting/computations/merging.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';

/** An email a member may see, the mailbox it is in, and the thread it is in. */
export interface InThread { id: number; mailbox: number; thread: number }

/** Of these emails, those the member may see. */
export const inThreads = (db: Sql, { member, organization }: Actor, emails: number[]): Promise<InThread[]> =>
  db.query<InThread>(
    `SELECT e.id, e.account_id AS mailbox, e.thread_ref AS thread FROM emails e JOIN accounts a ON a.id = e.account_id WHERE e.id = ANY($3::int[]) AND ${mayUse('$1', '$2')}`,
    [organization.id, member.id, emails],
  );

/** Whoever merges or separates threads of a mailbox, or keeps what arrived in it, does it alone: the others wait, and read what it left. */
export const mergingIn = async (db: Sql, mailboxId: number): Promise<void> => void (await db.query('SELECT id FROM accounts WHERE id = $1 FOR NO KEY UPDATE', [mailboxId]));

/** A thread as it is merged or separated: its values and the sorting lines that gave them, which thread took it, and what it gave that one. */
interface Held extends Holding { thread: number; into: number | null; gave: string[] }
interface Holding { values: Record<string, ValueOfEmail>; lines: Record<string, number> }

/** These threads and those they took, held until the end of the transaction: no email joins one meanwhile. */
async function heldWithTaken(db: Sql, threads: number[]): Promise<Held[]> {
  const rows = await db.query<{ thread: number; into: number | null; values: string; lines: string; gave: string }>(
    `SELECT id AS thread, merged_into AS "into", attributes_json AS values, lines_json AS lines, merged_gave AS gave FROM threads
      WHERE id = ANY($1::int[]) OR merged_into = ANY($1::int[]) ORDER BY id FOR UPDATE`,
    [threads],
  );
  return rows.map((row) => ({ ...row, values: JSON.parse(row.values), lines: JSON.parse(row.lines), gave: JSON.parse(row.gave) }));
}

/**
 * The threads a thread took leave it, with their emails, where each stood; the mailbox is to be told again what each is. What it knows of
 * each is what it was told of the card, or, when it was told nothing since they were merged, what it had been told of each on its own.
 */
async function takeApart(db: Sql, card: Held, leaving: Held[]): Promise<void> {
  await db.run('UPDATE emails SET thread_ref = merged_from, merged_from = NULL WHERE thread_ref = $1 AND merged_from IS NOT NULL', [card.thread]);
  await db.run(
    `UPDATE threads t SET merged_into = NULL, merged_gave = '[]', stood_since = now(), told_place = CASE WHEN c.told_alone IS NULL THEN c.told_place ELSE t.told_place END, told_at = NULL, tell_after = NULL, tell_since = now()
       FROM threads c WHERE c.id = $1 AND t.merged_into = c.id`,
    [card.thread],
  );
  card.values = valuesApart(card.values, leaving);
  await db.run(
    `UPDATE threads SET attributes_json = $2, told_place = CASE WHEN told_alone IS NULL THEN told_place ELSE NULLIF(told_alone, 'nothing') END, told_alone = NULL WHERE id = $1`,
    [card.thread, JSON.stringify(card.values)],
  );
}

/** Separates a thread from all it took: how many threads left it. */
export async function separate(db: Sql, thread: number): Promise<number> {
  const held = await heldWithTaken(db, [thread]);
  const leaving = held.filter(({ into }) => into === thread);
  const card = held.find((one) => one.thread === thread);
  if (card && leaving.length) await takeApart(db, card, leaving);
  return leaving.length;
}

/** What each thread taken gives the one that takes it, and which that is. */
const takenBy = async (db: Sql, card: number, gave: Map<number, string[]>): Promise<void> =>
  void (await db.run(
    `UPDATE threads t SET merged_into = $1, merged_gave = g.gave FROM unnest($2::int[], $3::text[]) AS g(id, gave) WHERE t.id = g.id`,
    [card, [...gave.keys()], [...gave.values()].map((keys) => JSON.stringify(keys))],
  ));

/** What the mailbox was told of a card is so of all it took before: each says it, before the card is told of with others. */
const toldWithCard = async (db: Sql, card: number): Promise<void> =>
  void (await db.run('UPDATE threads t SET told_place = c.told_place FROM threads c WHERE c.id = $1 AND t.merged_into = c.id AND c.told_alone IS NULL', [card]));

/**
 * What a thread is once it took others: with their values where it had none; and its mailbox is to be told all of its emails again. What saras
 * archived of one of them is said archived of the whole, so that it goes back when no case wants it there; what it was told of the thread
 * alone is kept until then (`told_alone`), for them to be separated before.
 */
const cardOf = async (db: Sql, card: number, taken: number[], { values, lines }: Holding): Promise<void> =>
  void (await db.run(
    `UPDATE threads SET attributes_json = $3, lines_json = $4, told_at = NULL, tell_after = NULL, tell_since = now(),
            told_alone = COALESCE(told_alone, told_place, 'nothing'),
            told_place = COALESCE(told_place, (SELECT min(x.told_place) FROM threads x WHERE x.id = ANY($2::int[]) AND x.told_place = 'archive'))
      WHERE id = $1`,
    [card, taken, JSON.stringify(values), JSON.stringify(lines)],
  ));

/** Has a thread take others, and all they had taken: how many it holds from now on, itself among them. */
export async function merge(db: Sql, into: number, others: number[]): Promise<number> {
  const held = await heldWithTaken(db, [into, ...others]);
  const one = (thread: number): Held => held.find((kept) => kept.thread === thread)!;
  const before = held.filter((kept) => kept.into === into).length;
  const takenOf = (thread: number): Held[] => held.filter((kept) => kept.into === thread);
  for (const other of others.filter((thread) => takenOf(thread).length)) await takeApart(db, one(other), takenOf(other));
  const taken = others.flatMap((thread) => [one(thread), ...takenOf(thread)]);
  const ids = taken.map(({ thread }) => thread);
  const { values, gave } = valuesTogether(one(into).values, taken);
  await db.run('UPDATE emails SET merged_from = thread_ref, thread_ref = $1 WHERE thread_ref = ANY($2::int[])', [into, ids]);
  await toldWithCard(db, into);
  await takenBy(db, into, gave);
  await cardOf(db, into, ids, { values, lines: linesTogether(one(into).lines, taken, gave) });
  return 1 + before + ids.length;
}
