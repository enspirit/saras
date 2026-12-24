// State: what the mailbox of a thread was last told of where its emails are, and since when the thread has something
// to be told (decision 0100). A trigger notes it when the step of a thread or its values change, a thread that starts has it from
// the start, an email that joins one notes it here, and so does a delay that passes, or a change of the cases. Here the threads to
// tell are read, once the time of Undo has passed, of mailboxes that answer, with what a case reads of them; noted as told; when
// the mailbox failed, left to wait; and, once their emails are in its bin, forgotten.
import type { Sql } from '../../../tooling/db.ts';
import type { Relocated } from '../../model/mailbox.ts';
import { isMachine } from '../../../../shared/machine.ts';
import { isNewsletter } from '../../../../shared/rule.ts';
import { STEPS } from '../../../../shared/workflow.ts';
import { us } from '../computations/sides.ts';
import type { StepKey } from '../../../../shared/workflow.ts';
import { FIRST, QUIET, RECIPIENTS } from './standing.ts';

/** A thread to tell its mailbox of: where it stands and for how many whole hours, its first email and its values, as a case reads them; what the mailbox was told, and whether emails joined since. */
export interface ToTell {
  thread: number;
  mailbox: number;
  status: StepKey;
  hours: number;
  fromAddr: string;
  subject: string;
  recipients: string[];
  newsletter: boolean;
  machine: boolean;
  values: Record<string, string>;
  toldPlace: 'archive' | 'bin' | null;
  fresh: boolean;
  /** Since when it is to tell, and when it was read: as the database says them, to the microsecond, which a `Date` would cut. */
  since: string;
  seen: string;
}

/** The kind of each step, by its key: a line names a step by either. */
const KINDS = JSON.stringify(Object.fromEntries(STEPS.map(({ key, kind }) => [key, kind])));
/** When the delay of a case `l` passes for a thread `t`: in hours, a day being 24 of them, as a case reads a thread (`hoursOf`), from when it last had something (`QUIET`). */
const PASSES = `${QUIET} + make_interval(hours => COALESCE(l.after_days, 0) * 24 + COALESCE(l.after_hours, 0))`;

/** The values a thread has, by attribute, of what it keeps: each with who or what gave it. */
const valuesHeld = (held: string): Record<string, string> =>
  Object.fromEntries(Object.entries(JSON.parse(held || '{}') as Record<string, { value?: string }>).flatMap(([key, { value }]) => (value === undefined ? [] : [[key, value]])));

/** The threads of an organisation that keeps no case have nothing to be told, but those saras archived, which may go back: a case written later says all of them are to tell. */
export const nothingToTellWithoutCase = async (db: Sql): Promise<void> =>
  void (await db.run(
    `UPDATE threads t SET tell_since = NULL, tell_after = NULL FROM accounts a
     WHERE a.id = t.account_id AND t.tell_since IS NOT NULL AND t.told_place IS DISTINCT FROM 'archive' AND NOT EXISTS (SELECT 1 FROM sorting_lines l WHERE l.org_id = a.org_id AND l.on_event = 'in')`,
  ));

/** A thread for which the delay of a case passed since it was last told has something to be told, at once: nobody takes a delay back. */
export const delaysPassed = async (db: Sql): Promise<void> =>
  void (await db.run(
    `UPDATE threads t SET tell_since = 'epoch' FROM accounts a, sorting_lines l
     WHERE a.id = t.account_id AND l.org_id = a.org_id AND l.on_event = 'in' AND (l.after_days IS NOT NULL OR l.after_hours IS NOT NULL) AND (l.account_id IS NULL OR l.account_id = a.id)
       AND t.tell_since IS NULL AND (t.status = ANY(l.standing_in) OR $1::jsonb ->> t.status = ANY(l.standing_in))
       AND ${PASSES} <= now() AND (t.told_at IS NULL OR ${PASSES} > t.told_at)`,
    [KINDS],
  ));

/** The threads of an organisation are all to tell: its cases changed, or how it archives. */
export const tellAll = async (db: Sql, organizationId: number): Promise<void> =>
  void (await db.run('UPDATE threads t SET tell_since = now() FROM accounts a WHERE a.id = t.account_id AND a.org_id = $1', [organizationId]));

/** The threads of a mailbox are all to tell: it changed where it archives. */
export const tellMailbox = async (db: Sql, mailboxId: number): Promise<void> => void (await db.run('UPDATE threads SET tell_since = now() WHERE account_id = $1', [mailboxId]));

/** Threads emails joined are to tell: the emails are told what their thread is. */
export const tellJoined = async (db: Sql, threads: number[]): Promise<void> =>
  void (threads.length && (await db.run('UPDATE threads SET tell_since = now() WHERE id = ANY($1::int[])', [threads])));

type Row = Omit<ToTell, 'newsletter' | 'machine' | 'values'> & { headers: string; held: string };

/**
 * The threads to tell since `seconds` at least, the oldest first: `limit` at most. Not of a mailbox whose last fetch failed, which
 * would fail this too, nor what waits after a failure.
 */
export const toTellSince = async (db: Sql, seconds: number, limit: number): Promise<ToTell[]> =>
  (await db.query<Row>(
    `SELECT t.id AS thread, t.account_id AS mailbox, t.status, floor(extract(epoch FROM now() - ${QUIET}) / 3600)::int AS hours,
            t.told_place AS "toldPlace", t.tell_since::text AS since, now()::text AS seen,
            EXISTS (SELECT 1 FROM emails e WHERE e.thread_ref = t.id AND NOT ${us('e')} AND (t.told_at IS NULL OR e.created_at > t.told_at)) AS fresh,
            f.from_addr AS "fromAddr", f.subject, ${RECIPIENTS}, f.headers_json AS headers, t.attributes_json AS held
     FROM threads t JOIN accounts a ON a.id = t.account_id ${FIRST}
     WHERE t.tell_since IS NOT NULL AND t.tell_since <= now() - make_interval(secs => $1)
       AND (t.tell_after IS NULL OR t.tell_after <= now()) AND a.last_error IS NULL
     ORDER BY t.tell_since, t.id LIMIT $2`,
    [seconds, limit],
  )).map(({ headers, held, ...row }) => ({ ...row, newsletter: isNewsletter(JSON.parse(headers || '{}')), machine: isMachine(JSON.parse(headers || '{}'), row.fromAddr), values: valuesHeld(held) }));

/** The emails a thread had received when it was read, those the mailbox is asked of: their Message-IDs, where they have one, and the numbers their host gave them. */
export async function messagesOf(db: Sql, { thread, seen }: Pick<ToTell, 'thread' | 'seen'>): Promise<{ messageIds: string[]; providerIds: string[] }> {
  const rows = await db.query<{ message: string | null; provider: string }>(
    `SELECT message_id AS message, provider_id AS provider FROM emails WHERE thread_ref = $1 AND NOT sent AND created_at <= $2::timestamptz ORDER BY id`,
    [thread, seen],
  );
  const each = (ids: (string | null)[]): string[] => [...new Set(ids.filter((id): id is string => Boolean(id)))];
  return { messageIds: each(rows.map((row) => row.message)), providerIds: each(rows.map((row) => row.provider)) };
}

/**
 * The mailbox was told: what it now knows of the thread, as of when it was read. Whether it was told the emails are read is no more
 * kept (`told_read`, decision 0112): a member reading them tells it. If the thread changed meanwhile, it is still to
 * tell, and as of when it was told before: an email a fetch kept while it was told, which it did not see, is then still one that
 * joined since, and is told what its thread is. Where it knows what it knew when the thread was read, nothing is written of it: a
 * thread that started again meanwhile (decision 0141) is not said archived by saras again.
 */
export const told = async (db: Sql, { thread, since, seen, toldPlace }: Pick<ToTell, 'thread' | 'since' | 'seen'> & Partial<Pick<ToTell, 'toldPlace'>>, now: { place: string | null }): Promise<void> =>
  void (await db.run(
    `UPDATE threads SET told_place = CASE WHEN $5::boolean THEN told_place ELSE $4 END, told_at = CASE WHEN tell_since = $2::timestamptz THEN $3::timestamptz ELSE told_at END, tell_after = NULL,
       told_alone = CASE WHEN tell_since = $2::timestamptz THEN NULL ELSE told_alone END, tell_since = CASE WHEN tell_since = $2::timestamptz THEN NULL ELSE tell_since END
     WHERE id = $1`,
    [thread, since, seen, now.place, toldPlace !== undefined && toldPlace === now.place],
  ));

/**
 * Threads whose emails their mailbox put in the bin, as their cases want, are forgotten, with all they held: their emails, their
 * proposals, their drafts and their files (decision 0132). Not one that changed while its mailbox was told, which is still to tell;
 * nor one a member merged into another meanwhile, whose emails are that one's (decision 0157); one whose reply is leaving is to tell
 * again, and is forgotten once it left. How many were forgotten.
 */
export async function forgetBinned(db: Sql, threads: number[]): Promise<number> {
  if (!threads.length) return 0;
  const leaving = `EXISTS (SELECT 1 FROM replies r JOIN emails e ON e.id = r.email_id WHERE e.thread_ref = threads.id AND r.mode = 'leaving')`;
  await db.run(`UPDATE threads SET tell_since = now() WHERE id = ANY($1::int[]) AND told_place = 'bin' AND tell_since IS NULL AND ${leaving}`, [threads]);
  return db.run(`DELETE FROM threads WHERE id = ANY($1::int[]) AND told_place = 'bin' AND tell_since IS NULL AND merged_into IS NULL`, [threads]);
}

/** Threads a mailbox failed to hear of wait before it is asked again. */
export const waitAfterFailure = async (db: Sql, threads: number[], minutes: number): Promise<void> =>
  void (await db.run('UPDATE threads SET tell_after = now() + make_interval(mins => $2) WHERE id = ANY($1::int[])', [threads, minutes]));

/** Emails the mailbox moved are known by the number its host gives them now, in the folder they are in. */
export async function relocate(db: Sql, mailbox: number, relocated: Relocated[]): Promise<void> {
  for (const { messageId, providerId, folder } of relocated) {
    await db.run(`UPDATE emails SET provider_id = $3, folder = $4 WHERE account_id = $1 AND NOT sent AND btrim(message_id, '<>') = btrim($2, '<>')`, [mailbox, messageId, providerId, folder]);
  }
}
