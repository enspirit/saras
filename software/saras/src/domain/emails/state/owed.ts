// State: what a thread owes its mailbox since it moved (decision 0098). A trigger notes, at every move, the step the mailbox last
// knew the thread in and when it moved; a thread that comes back to that step owes nothing. Here what is owed is read, once the
// time of Undo has passed, of mailboxes that answer, with what a rule reads of the thread; forgotten once handed over; and, when
// the mailbox failed, left to wait.
import type { Sql } from '../../../tooling/db.ts';
import type { Relocated } from '../../model/mailbox.ts';
import { isNewsletter } from '../../../../shared/rule.ts';
import { FIRST } from './standing.ts';

/** A move a thread owes its mailbox: from the step the mailbox knew, to where it stands, since when; and its first email, as a rule reads it. */
export interface Owed {
  thread: number;
  mailbox: number;
  from: string;
  to: string;
  /** As the database says it, to the microsecond: a `Date` would cut it to the millisecond, and match nothing. */
  since: string;
  fromAddr: string;
  subject: string;
  newsletter: boolean;
  /** The values it has, by the key of their attribute. */
  values: Record<string, string>;
}

/** The values a thread has, by attribute, of what it keeps: each with who or what gave it. */
const valuesHeld = (held: string): Record<string, string> =>
  Object.fromEntries(Object.entries(JSON.parse(held || '{}') as Record<string, { value?: string }>).flatMap(([key, { value }]) => (value === undefined ? [] : [[key, value]])));

/**
 * What is owed since `seconds` at least, the oldest first: `limit` at most. Not of a mailbox whose last fetch failed, which would
 * fail this too, nor what waits after a failure.
 */
export const owedSince = async (db: Sql, seconds: number, limit: number): Promise<Owed[]> =>
  (await db.query<Omit<Owed, 'newsletter' | 'values'> & { headers: string; held: string }>(
    `SELECT t.id AS thread, t.account_id AS mailbox, t.owed_from AS "from", t.status AS "to", t.owed_since::text AS since,
            f.from_addr AS "fromAddr", f.subject, f.headers_json AS headers, t.attributes_json AS held
     FROM threads t JOIN accounts a ON a.id = t.account_id ${FIRST}
     WHERE t.owed_from IS NOT NULL AND t.owed_since <= now() - make_interval(secs => $1)
       AND (t.owed_after IS NULL OR t.owed_after <= now()) AND a.last_error IS NULL
     ORDER BY t.owed_since, t.id LIMIT $2`,
    [seconds, limit],
  )).map(({ headers, held, ...owed }) => ({ ...owed, newsletter: isNewsletter(JSON.parse(headers || '{}')), values: valuesHeld(held) }));

/** What is owed to the mailboxes of an organisation that keeps no line on a move is forgotten: a rule written later acts on what moves next. */
export const forgetOwedWithoutRule = async (db: Sql): Promise<void> =>
  void (await db.run(
    `UPDATE threads t SET owed_from = NULL, owed_since = NULL, owed_after = NULL FROM accounts a
     WHERE a.id = t.account_id AND t.owed_from IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sorting_lines l WHERE l.org_id = a.org_id AND l.on_event = 'move')`,
  ));

/** The Message-IDs of the emails the thread received before it moved: those the mailbox holds in the folder watched. */
export const messagesMoved = async (db: Sql, { thread, since }: Pick<Owed, 'thread' | 'since'>): Promise<string[]> =>
  (await db.query<{ id: string }>(
    `SELECT message_id AS id FROM emails WHERE thread_ref = $1 AND NOT sent AND message_id IS NOT NULL AND message_id <> '' AND created_at <= $2::timestamptz ORDER BY id`,
    [thread, since],
  )).map((row) => row.id);

/**
 * What was owed is handed over: forgotten. If the thread moved meanwhile, the mailbox now knows it where it was handed: it owes the
 * move from there, unless it stands there again.
 */
export const handedOver = async (db: Sql, { thread, since, to }: Pick<Owed, 'thread' | 'since' | 'to'>): Promise<void> =>
  void (await db.run(
    `UPDATE threads SET
       owed_from = CASE WHEN owed_since = $2::timestamptz OR status = $3 THEN NULL ELSE $3 END,
       owed_since = CASE WHEN owed_since = $2::timestamptz OR status = $3 THEN NULL ELSE COALESCE(owed_since, now()) END,
       owed_after = NULL
     WHERE id = $1`,
    [thread, since, to],
  ));

/** Moves a mailbox failed to take wait before it is asked again. */
export const waitAfterFailure = async (db: Sql, threads: number[], minutes: number): Promise<void> =>
  void (await db.run('UPDATE threads SET owed_after = now() + make_interval(mins => $2) WHERE id = ANY($1::int[])', [threads, minutes]));

/** Emails the mailbox moved are known by the number its host gives them now, in the folder they are in. */
export async function relocate(db: Sql, mailbox: number, relocated: Relocated[]): Promise<void> {
  for (const { messageId, providerId, folder } of relocated) {
    await db.run(`UPDATE emails SET provider_id = $3, folder = $4 WHERE account_id = $1 AND NOT sent AND btrim(message_id, '<>') = btrim($2, '<>')`, [mailbox, messageId, providerId, folder]);
  }
}
