// State: the threads that stand in a step, as a rule reads them; what a rule gives them, written here and nowhere else; and what a
// member takes back of it (decisions 0071, 0077).
import type { Sql } from '../../../tooling/db.ts';
import type { Gives } from '../../../../shared/rule.ts';
import { FIRST_STEP } from '../../../../shared/workflow.ts';
import type { Actor } from '../../world.ts';
import { firstFirst, us } from '../computations/sides.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';

/**
 * A thread as a rule reads it: its mailbox, who wrote its first email, whether that email is us and whether it answers an email the
 * thread does not hold (sides.ts says which is first, and us), and whether a reply was written in it: kept, leaving, or left.
 */
export interface Standing {
  id: number;
  /** Its first email, by which a member names the thread. */
  emailId: number;
  mailbox: number;
  fromAddr: string;
  us: boolean;
  answers: boolean;
  written: boolean;
}

/** Whether a reply was written in thread `t`, whatever became of it. */
const WRITTEN = 'EXISTS (SELECT 1 FROM replies r JOIN emails e ON e.id = r.email_id WHERE e.thread_ref = t.id)';

/** The domain of an address, as `domainOf` (shared/rule.ts) says it: what follows its last `@`, in lower case. */
const domainOf = (address: string): string => `lower(btrim(substring(${address} from '@([^@]*)$')))`;

/**
 * The threads of the mailboxes a member may use that stand in a step, with what a rule reads of them; of those, when `startedAt` names
 * domains, only the threads somebody at one of them began: those a rule that reads the sender may speak of, however many stand there.
 */
export const threadsStandingIn = (db: Sql, { member, organization }: Actor, status: string, startedAt: string[] | null): Promise<Standing[]> =>
  db.query<Standing>(
    `SELECT t.id, f.id AS "emailId", t.account_id AS mailbox, f.from_addr AS "fromAddr", f.us, f.in_reply_to <> '' AS answers, ${WRITTEN} AS written
       FROM threads t JOIN accounts a ON a.id = t.account_id
       JOIN LATERAL (SELECT y.id, y.from_addr, y.in_reply_to, ${us('y')} AS us FROM emails y WHERE y.thread_ref = t.id ORDER BY ${firstFirst('y')} LIMIT 1) f ON true
      WHERE ${mayUse('$1', '$2')} AND t.status = $3 AND ($4::text[] IS NULL OR ${domainOf('f.from_addr')} = ANY($4::text[])) ORDER BY t.id`,
    [organization.id, member.id, status, startedAt],
  );

/**
 * Gives threads what a rule gives them, where they still stand where it read them and nobody wrote a reply in them since: they say
 * which rule did. The step only, yet: the values of the other attributes, when a rule gives them, are written here too. Those it changed.
 */
export async function giveByRule(db: Sql, rule: string, from: string, given: { id: number; gives: Gives }[]): Promise<number[]> {
  const changed: number[] = [];
  for (const status of new Set(given.map(({ gives }) => gives.status))) {
    const ids = given.filter(({ gives }) => gives.status === status).map(({ id }) => id);
    const rows = await db.query<{ id: number }>(`UPDATE threads t SET status = $1, status_rule = $2 WHERE t.id = ANY($3::int[]) AND t.status = $4 AND NOT ${WRITTEN} RETURNING t.id`, [status, rule, ids, from]);
    changed.push(...rows.map(({ id }) => Number(id)));
  }
  return changed;
}

/**
 * What a member takes back of what a rule gave: of the threads of these emails, in the mailboxes they may use, those that stand where
 * the rule put them and say so, which nobody moved since, are to sort again, as a member's move. The emails of those it moved.
 */
export const takenBackFromRule = async (db: Sql, { member, organization }: Actor, emails: number[], rule: string): Promise<number[]> =>
  (await db.query<{ id: number }>(
    `UPDATE threads t SET status = $4, status_rule = NULL FROM emails e JOIN accounts a ON a.id = e.account_id
      WHERE e.id = ANY($3::int[]) AND t.id = e.thread_ref AND ${mayUse('$1', '$2')} AND t.status_rule = $5 RETURNING e.id`,
    [organization.id, member.id, emails, FIRST_STEP, rule],
  )).map(({ id }) => Number(id));
