// State: what a thread owes its mailbox since it moved (decision 0091). A trigger notes, at every move, the step the mailbox last
// knew the thread in and when it moved; a thread that comes back to that step owes nothing. Here what is owed is read, once the
// time of Undo has passed, and forgotten once handed over, unless the thread moved again meanwhile.
import type { Sql } from '../../../tooling/db.ts';

/** A move a thread owes its mailbox: from the step the mailbox knew, to where it stands, since when. */
export interface Owed {
  thread: number;
  mailbox: number;
  from: string;
  to: string;
  /** As the database says it, to the microsecond: a `Date` would cut it to the millisecond, and match nothing. */
  since: string;
}

/** What is owed since `seconds` at least, the oldest first: `limit` at most. */
export const owedSince = (db: Sql, seconds: number, limit: number): Promise<Owed[]> =>
  db.query<Owed>(
    `SELECT t.id AS thread, t.account_id AS mailbox, t.mirror_from AS "from", t.status AS "to", t.mirror_since::text AS since
     FROM threads t
     WHERE t.mirror_from IS NOT NULL AND t.mirror_since <= now() - make_interval(secs => $1)
     ORDER BY t.mirror_since, t.id LIMIT $2`,
    [seconds, limit],
  );

/** What is owed to a mailbox none of whose switches is on is forgotten: a switch turned on later acts on what moves next. */
export const forgetOwedToNoSwitch = async (db: Sql): Promise<void> =>
  void (await db.run(
    `UPDATE threads t SET mirror_from = NULL, mirror_since = NULL FROM accounts a
     WHERE a.id = t.account_id AND t.mirror_from IS NOT NULL AND NOT (a.mirror_read OR a.mirror_archive OR a.mirror_back)`,
  ));

/** The Message-IDs of the emails the thread received before it moved: those the mailbox holds in the folder watched. */
export const messagesMoved = async (db: Sql, { thread, since }: Owed): Promise<string[]> =>
  (await db.query<{ id: string }>(
    `SELECT message_id AS id FROM emails WHERE thread_ref = $1 AND NOT sent AND message_id IS NOT NULL AND message_id <> '' AND created_at <= $2::timestamptz ORDER BY id`,
    [thread, since],
  )).map((row) => row.id);

/** What was owed is handed over: forgotten, unless the thread moved again since it was read. */
export const handedOver = async (db: Sql, { thread, since }: Owed): Promise<void> =>
  void (await db.run('UPDATE threads SET mirror_from = NULL, mirror_since = NULL WHERE id = $1 AND mirror_since = $2::timestamptz', [thread, since]));
