// State: the threads that stand in a step, as a rule reads them, and what a rule gives them (decision 0077).
import type { Sql } from '../../../tooling/db.ts';
import type { Actor } from '../../world.ts';
import { firstFirst, us } from '../computations/sides.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';

/** A thread as a rule reads it: its mailbox, who wrote its first email, whether that email is us (sides.ts: its first email and us are said there), and whether a reply was written in it: a draft kept, one that is leaving, or one that left. */
export interface Standing {
  id: number;
  /** Its first email, by which a member names the thread. */
  emailId: number;
  mailbox: number;
  fromAddr: string;
  ours: boolean;
  written: boolean;
}

/** Whether a reply was written in thread `t`, whatever became of it. */
const WRITTEN = 'EXISTS (SELECT 1 FROM replies r JOIN emails e ON e.id = r.email_id WHERE e.thread_ref = t.id)';

/**
 * The threads of the mailboxes a member may use that stand in a step and that somebody at one of these domains started: those a rule
 * that reads the sender may speak of, and no other, however many stand there.
 */
export const threadsStandingIn = (db: Sql, { member, organization }: Actor, status: string, domains: string[]): Promise<Standing[]> =>
  db.query<Standing>(
    `SELECT t.id, f.id AS "emailId", t.account_id AS mailbox, f.from_addr AS "fromAddr", f.ours,
            ${WRITTEN} AS written
       FROM threads t JOIN accounts a ON a.id = t.account_id
       JOIN LATERAL (SELECT y.id, y.from_addr, ${us('y')} AS ours FROM emails y WHERE y.thread_ref = t.id ORDER BY ${firstFirst('y')} LIMIT 1) f ON true
      WHERE ${mayUse('$1', '$2')} AND t.status = $3 AND split_part(lower(btrim(f.from_addr)), '@', 2) = ANY($4::text[]) ORDER BY t.id`,
    [organization.id, member.id, status, domains],
  );

/** Where a rule puts threads that still stand where it read them, and in which nobody wrote a reply since: they say which rule did. Those it moved. */
export const sortByRule = async (db: Sql, ids: number[], from: string, status: string, rule: string): Promise<number[]> =>
  (await db.query<{ id: number }>(`UPDATE threads t SET status = $1, status_rule = $2 WHERE t.id = ANY($3::int[]) AND t.status = $4 AND NOT ${WRITTEN} RETURNING t.id`, [status, rule, ids, from])).map(({ id }) => Number(id));
