// State: what changed in threads since a moment: of each, how many of its emails written after it are
// theirs, how many ours, and the member who sent the newest of ours, when saras sent it (a reply of
// that mailbox carries the Message-ID of the email it became); nobody when it left from elsewhere. Whose an email is, is the central module's to say (computations/sides.ts).
import type { Box, ThreadChanges, ThreadsOfBox } from '../../../../shared/email.ts';
import type { Sql } from '../../../tooling/db.ts';
import { STEP_KEYS } from '../../../../shared/workflow.ts';
import { SIDES } from '../computations/sides.ts';
import { cameInSince, changedInEachStep } from '../computations/since.ts';
import type { Actor } from '../../world.ts';
import { countThreadsMeeting } from './threads.ts';

/** What changed in the threads `among` names (`= ANY($2)`, a subquery), since the moment given as parameter `n`. */
export const changesAmong = (among: string, n: number): string => `SELECT y.thread_ref AS id,
  (count(*) FILTER (WHERE NOT ${SIDES.ours('y')}))::int AS theirs, (count(*) FILTER (WHERE ${SIDES.ours('y')}))::int AS ours,
  (SELECT u.name FROM (SELECT z.account_id, z.message_id FROM emails z
      WHERE z.thread_ref = y.thread_ref AND ${cameInSince('z', n)} AND ${SIDES.ours('z')} ORDER BY z.date DESC, z.id DESC LIMIT 1) z
    JOIN replies r ON r.message_id = z.message_id AND r.mode = 'sent' AND COALESCE(r.account_id, (SELECT q.account_id FROM emails q WHERE q.id = r.email_id)) = z.account_id
    JOIN users u ON u.id = r.user_id) AS by
  FROM emails y JOIN accounts a ON a.id = y.account_id AND a.org_id = $1 WHERE y.thread_ref ${among} AND ${cameInSince('y', n)} GROUP BY y.thread_ref`;

/** What changed since a moment in each of these threads, which the member may see, of the mailboxes of their organisation, by thread: those where nothing did are not there. */
export async function changesIn(db: Sql, { organization }: Actor, threads: number[], since: Date): Promise<Map<number, ThreadChanges>> {
  if (!threads.length) return new Map();
  const rows = await db.query<ThreadChanges & { id: number }>(changesAmong('= ANY($2)', 3), [organization.id, threads, since]);
  return new Map(rows.map(({ id, ...changes }) => [id, changes]));
}

/** How many threads the member may see changed since a moment, in each step. */
export async function changedPerStep(db: Sql, actor: Actor, since: Date): Promise<Record<Box, number>> {
  const counts = await countThreadsMeeting(db, actor, changedInEachStep(since));
  return Object.fromEntries(STEP_KEYS.map((step, index) => [step, counts[index] ?? 0])) as Record<Box, number>;
}

/** The threads read, each with what changed in it since a moment, when one is asked. */
export async function withChanges(db: Sql, actor: Actor, read: ThreadsOfBox, since?: Date): Promise<ThreadsOfBox> {
  if (!since) return read;
  const changes = await changesIn(db, actor, read.threads.map((t) => t.id), since);
  return { ...read, threads: read.threads.map((t) => (changes.has(t.id) ? { ...t, changes: changes.get(t.id) } : t)) };
}

/** The last email kept for a mailbox so far: what is kept after it is newer to saras. */
export const lastKept = async (db: Sql, mailboxId: number): Promise<number> =>
  (await db.one<{ id: number | null }>('SELECT max(id) AS id FROM emails WHERE account_id = $1', [mailboxId]))?.id ?? 0;

/** When the oldest email kept for a mailbox after another came in (when it was written, but not after saras kept it): what a fetch brought; none when it brought none. */
export async function oldestKeptAfter(db: Sql, mailboxId: number, after: number): Promise<Date | null> {
  const row = await db.one<{ oldest: Date | null }>('SELECT min(LEAST(date, created_at)) AS oldest FROM emails WHERE account_id = $1 AND id > $2', [mailboxId, after]);
  return row?.oldest ?? null;
}
