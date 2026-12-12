// State: the threads that stand in a step, as a rule reads them, and what a rule gives them (decision 0077).
import type { Sql } from '../../../tooling/db.ts';
import type { Actor } from '../../world.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';

/** A thread as a rule reads it: its mailbox, who wrote its first email, and whether we did. */
export interface Standing {
  id: number;
  mailbox: number;
  fromAddr: string;
  ours: boolean;
}

/** The threads of the mailboxes a member may use that stand in a step. */
export const threadsStandingIn = (db: Sql, { member, organization }: Actor, status: string): Promise<Standing[]> =>
  db.query<Standing>(
    `SELECT t.id, t.account_id AS mailbox, f.from_addr AS "fromAddr", f.sent AS ours
       FROM threads t JOIN accounts a ON a.id = t.account_id
       JOIN LATERAL (SELECT e.from_addr, e.sent FROM emails e WHERE e.thread_ref = t.id ORDER BY e.date, e.id LIMIT 1) f ON true
      WHERE ${mayUse('$1', '$2')} AND t.status = $3 ORDER BY t.id`,
    [organization.id, member.id, status],
  );

/** Where a rule puts threads that still stand where it read them: they say which rule did. How many it moved. */
export const sortByRule = (db: Sql, ids: number[], from: string, status: string, rule: string): Promise<number> =>
  db.run('UPDATE threads SET status = $1, status_rule = $2 WHERE id = ANY($3::int[]) AND status = $4', [status, rule, ids, from]);
