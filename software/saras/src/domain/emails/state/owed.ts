// State: what a thread owes its mailbox since it moved (decision 0091). A trigger notes, at every move, the step the mailbox last
// knew the thread in and when it moved; a thread that comes back to that step owes nothing. Here what is owed is read, once the
// time of Undo has passed, of mailboxes that answer; forgotten once handed over; and, when the mailbox failed, left to wait.
import type { Sql } from '../../../tooling/db.ts';
import type { Relocated } from '../../model/mailbox.ts';
import { MAY_CHANGE } from '../../mailboxes/state/mailboxes.ts';

/** A move a thread owes its mailbox: from the step the mailbox knew, to where it stands, since when. */
export interface Owed {
  thread: number;
  mailbox: number;
  from: string;
  to: string;
  /** As the database says it, to the microsecond: a `Date` would cut it to the millisecond, and match nothing. */
  since: string;
}

/**
 * What is owed since `seconds` at least, the oldest first: `limit` at most. Not of a mailbox whose last fetch failed, which would
 * fail this too, nor what waits after a failure.
 */
export const owedSince = (db: Sql, seconds: number, limit: number): Promise<Owed[]> =>
  db.query<Owed>(
    `SELECT t.id AS thread, t.account_id AS mailbox, t.mirror_from AS "from", t.status AS "to", t.mirror_since::text AS since
     FROM threads t JOIN accounts a ON a.id = t.account_id
     WHERE t.mirror_from IS NOT NULL AND t.mirror_since <= now() - make_interval(secs => $1)
       AND (t.mirror_after IS NULL OR t.mirror_after <= now()) AND a.last_error IS NULL
     ORDER BY t.mirror_since, t.id LIMIT $2`,
    [seconds, limit],
  );

/**
 * What is owed to a mailbox none of whose switches is on, or that saras may no longer change, is forgotten: a switch turned on, or a
 * permission granted, later acts on what moves next.
 */
export const forgetOwedToNoSwitch = async (db: Sql): Promise<void> =>
  void (await db.run(
    `UPDATE threads t SET mirror_from = NULL, mirror_since = NULL, mirror_after = NULL FROM accounts a
     WHERE a.id = t.account_id AND t.mirror_from IS NOT NULL AND NOT (${MAY_CHANGE('a')} AND (a.mirror_read OR a.mirror_archive OR a.mirror_back))`,
  ));

/** The Message-IDs of the emails the thread received before it moved: those the mailbox holds in the folder watched. */
export const messagesMoved = async (db: Sql, { thread, since }: Owed): Promise<string[]> =>
  (await db.query<{ id: string }>(
    `SELECT message_id AS id FROM emails WHERE thread_ref = $1 AND NOT sent AND message_id IS NOT NULL AND message_id <> '' AND created_at <= $2::timestamptz ORDER BY id`,
    [thread, since],
  )).map((row) => row.id);

/**
 * What was owed is handed over: forgotten. If the thread moved meanwhile, the mailbox now knows it where it was handed: it owes the
 * move from there, unless it stands there again.
 */
export const handedOver = async (db: Sql, { thread, since, to }: Owed): Promise<void> =>
  void (await db.run(
    `UPDATE threads SET
       mirror_from = CASE WHEN mirror_since = $2::timestamptz OR status = $3 THEN NULL ELSE $3 END,
       mirror_since = CASE WHEN mirror_since = $2::timestamptz OR status = $3 THEN NULL ELSE COALESCE(mirror_since, now()) END,
       mirror_after = NULL
     WHERE id = $1`,
    [thread, since, to],
  ));

/** Moves a mailbox failed to take wait before it is asked again. */
export const waitAfterFailure = async (db: Sql, threads: number[], minutes: number): Promise<void> =>
  void (await db.run('UPDATE threads SET mirror_after = now() + make_interval(mins => $2) WHERE id = ANY($1::int[])', [threads, minutes]));

/** Emails the mailbox moved are known by the number its host gives them now, in the folder they are in (decision 0091). */
export async function relocate(db: Sql, mailbox: number, relocated: Relocated[]): Promise<void> {
  for (const { messageId, providerId, folder } of relocated) {
    await db.run(`UPDATE emails SET provider_id = $3, folder = $4 WHERE account_id = $1 AND NOT sent AND btrim(message_id, '<>') = btrim($2, '<>')`, [mailbox, messageId, providerId, folder]);
  }
}
