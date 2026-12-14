// State: what changed in threads since a moment: of each, how many of its emails written after it are
// theirs, how many ours, and the member who sent the newest of ours, when saras sent it (a reply of
// that mailbox carries the Message-ID of the email it became); nobody when it left from elsewhere. Whose an email is, is the central module's to say (computations/sides.ts).
import type { Box, ThreadChanges, ThreadsOfBox } from '../../../../shared/email.ts';
import type { Sql } from '../../../tooling/db.ts';
import { STEP_KEYS } from '../../../../shared/workflow.ts';
import { SIDES } from '../computations/sides.ts';
import { changedInEachStep } from '../computations/since.ts';
import type { Actor } from '../../world.ts';
import { countThreadsMeeting } from './threads.ts';

const CHANGES = `SELECT y.thread_ref AS id,
  (count(*) FILTER (WHERE NOT ${SIDES.ours('y')}))::int AS theirs, (count(*) FILTER (WHERE ${SIDES.ours('y')}))::int AS ours,
  (SELECT u.name FROM (SELECT z.account_id, z.message_id FROM emails z
      WHERE z.thread_ref = y.thread_ref AND z.date > $3 AND ${SIDES.ours('z')} ORDER BY z.date DESC, z.id DESC LIMIT 1) z
    JOIN replies r ON r.message_id = z.message_id AND r.mode = 'sent' AND COALESCE(r.account_id, (SELECT q.account_id FROM emails q WHERE q.id = r.email_id)) = z.account_id
    JOIN users u ON u.id = r.user_id) AS by
  FROM emails y JOIN accounts a ON a.id = y.account_id AND a.org_id = $1 WHERE y.thread_ref = ANY($2) AND y.date > $3 GROUP BY y.thread_ref`;

/** What changed since a moment in each of these threads, which the member may see, of the mailboxes of their organisation, by thread: those where nothing did are not there. */
export async function changesIn(db: Sql, { organization }: Actor, threads: number[], since: Date): Promise<Map<number, ThreadChanges>> {
  if (!threads.length) return new Map();
  const rows = await db.query<ThreadChanges & { id: number }>(CHANGES, [organization.id, threads, since]);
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
