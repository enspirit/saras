// State: the threads that stand in a step, as a rule reads them; what a rule gives them, written here and nowhere else; and what a
// member takes back of it (decisions 0071, 0077).
import type { Sql } from '../../../tooling/db.ts';
import type { Held, LinesByKey } from '../../rules/computations/given.ts';
import type { Actor } from '../../world.ts';
import { SIDES, firstFirst, us } from '../computations/sides.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';
import { isMachine } from '../../../../shared/machine.ts';
import { isNewsletter } from '../../../../shared/rule.ts';
import { FIRST_STEP } from '../../../../shared/workflow.ts';

/**
 * A thread as a rule reads it: its mailbox, who wrote its first email, its subject and whether it is a newsletter, whether that email is us and whether it answers an email the
 * thread does not hold (sides.ts says which is first, and us), whether a reply was written in it: kept, leaving, or left; and what it holds.
 */
export interface Standing extends Held {
  id: number;
  /** Its first email, by which a member names the thread. */
  emailId: number;
  mailbox: number;
  fromAddr: string;
  subject: string;
  /** The addresses its first email was sent to, in To and in Cc (decision 0159). */
  recipients: string[];
  newsletter: boolean;
  machine: boolean;
  /** Whether its first email carries a file (decision 0154). */
  files: boolean;
  us: boolean;
  answers: boolean;
  written: boolean;
  /** Whether an email of it is not read yet. */
  unread: boolean;
  /** Whether its newest email is ours: who wrote last (sides.ts). */
  oursLast: boolean;
}

/** Whether a reply was written in thread `t`, whatever became of it, since it started: when it was fetched, or again when its organisation was reset (decision 0141). */
const WRITTEN = 'EXISTS (SELECT 1 FROM replies r JOIN emails e ON e.id = r.email_id WHERE e.thread_ref = t.id AND (t.started_again IS NULL OR r.sent_at > t.started_again))';

/** The domain of an address, as `domainOf` (shared/rule.ts) says it: what follows its last `@`, in lower case. */
const domainOf = (address: string): string => `lower(btrim(substring(${address} from '@([^@]*)$')))`;

/** The addresses the first email `f` of a thread was sent to, in To and in Cc, as `sentToOf` says them (computations/recipients.ts). */
export const RECIPIENTS = `ARRAY(SELECT r ->> 'address' FROM jsonb_array_elements(f.to_json::jsonb || f.cc_json::jsonb) r) AS recipients`;

const STANDING = `t.id, f.id AS "emailId", t.account_id AS mailbox, f.from_addr AS "fromAddr", f.subject, ${RECIPIENTS}, f.headers_json AS headers, f.us, f.attachments_json NOT IN ('', '[]') AS files, f.in_reply_to <> '' AS answers, ${WRITTEN} AS written,
  t.status, t.status_rule AS "statusRule", t.attributes_json AS values, EXISTS (SELECT 1 FROM emails x WHERE x.thread_ref = t.id AND NOT x.read) AS unread,
  COALESCE((SELECT ${SIDES.ours('n')} FROM emails n WHERE n.thread_ref = t.id ORDER BY n.date DESC, n.id DESC LIMIT 1), false) AS "oursLast"`;
export const FIRST = `JOIN LATERAL (SELECT y.id, y.from_addr, y.subject, y.to_json, y.cc_json, y.headers_json, y.attachments_json, y.in_reply_to, ${us('y')} AS us FROM emails y WHERE y.thread_ref = t.id ORDER BY ${firstFirst('y')} LIMIT 1) f ON true`;
/** Since when a thread `t` rests: the later of the moment it came to its step and the moment its last email came, what a rest and a delay count from (decision 0126). */
export const QUIET = 'GREATEST(t.stood_since, t.came_at)';
/** A thread as it is read: its values and the headers of its first email are kept as text. */
type StandingRow = Omit<Standing, 'values' | 'newsletter' | 'machine'> & { values: string; headers: string };
const standingOf = ({ headers, ...row }: StandingRow): Standing => ({ ...row, newsletter: isNewsletter(JSON.parse(headers || '{}')), machine: isMachine(JSON.parse(headers || '{}'), row.fromAddr), values: JSON.parse(row.values) });

/**
 * The threads of the mailboxes a member may use that stand in a step, with what a rule reads of them; of those, when `startedAt` names
 * domains, only the threads somebody at one of them began: those a rule that reads the sender may speak of, however many stand there.
 * `everywhere`, those of every mailbox of the member's organisation, as a fetch reads them: for the software, which shows none of them.
 */
export const threadsStandingIn = async (db: Sql, { member, organization }: Actor, status: string, startedAt: string[] | null, everywhere = false): Promise<Standing[]> =>
  (await db.query<StandingRow>(
    `SELECT ${STANDING} FROM threads t JOIN accounts a ON a.id = t.account_id ${FIRST}
      WHERE (${mayUse('$1', '$2')} OR ($5 AND a.org_id = $1)) AND t.status = $3 AND ($4::text[] IS NULL OR ${domainOf('f.from_addr')} = ANY($4::text[])) ORDER BY t.id`,
    [organization.id, member.id, status, startedAt, everywhere],
  )).map(standingOf);

/**
 * The threads these emails begin, in the mailboxes a member may use, wherever they stand, with what a rule reads of them: reached from
 * the emails, so that only those threads are read. An email that does not begin its thread names none.
 */
export const threadsBegunBy = async (db: Sql, { member, organization }: Actor, emails: number[]): Promise<Standing[]> =>
  (await db.query<StandingRow>(
    `SELECT ${STANDING} FROM emails e JOIN threads t ON t.id = e.thread_ref JOIN accounts a ON a.id = t.account_id ${FIRST}
      WHERE e.id = ANY($3::int[]) AND f.id = e.id AND ${mayUse('$1', '$2')} ORDER BY t.id`,
    [organization.id, member.id, emails],
  )).map(standingOf);

/** A thread a rule changes: what it held when it was read, and what it holds from now on. */
export interface Rewritten {
  id: number;
  was: Held;
  next: Held;
  /** What of it a sorting line gave, and which: kept beside what the thread holds, for who asks which rule did it (decision 0156). */
  lines?: LinesByKey;
}

/** Writes what threads hold from now on, where they still hold what was read of them, and `guard` is true: those it changed. */
async function rewrite(db: Sql, threads: Rewritten[], guard: string): Promise<number[]> {
  if (!threads.length) return [];
  const rows = await db.query<{ id: number }>(
    `UPDATE threads t SET status = g.status, status_rule = g.rule, attributes_json = g.next::text, lines_json = (t.lines_json::jsonb || g.lines)::text
       FROM jsonb_to_recordset($1::jsonb) AS g(id int, status text, rule text, next jsonb, was_status text, was_rule text, was jsonb, lines jsonb)
      WHERE t.id = g.id AND t.status = g.was_status AND t.status_rule IS NOT DISTINCT FROM g.was_rule AND t.attributes_json::jsonb = g.was AND ${guard} RETURNING t.id`,
    [JSON.stringify(threads.map(({ id, was, next, lines = {} }) => ({ id, lines, status: next.status, rule: next.statusRule, next: next.values, was_status: was.status, was_rule: was.statusRule, was: was.values })))],
  );
  return rows.map(({ id }) => Number(id));
}

/** Gives threads what a rule gives them, where they still hold what it read and nobody wrote a reply in them since: those it changed. */
export const giveByRule = (db: Sql, threads: Rewritten[]): Promise<number[]> => rewrite(db, threads, `NOT ${WRITTEN}`);

/**
 * What threads of a mailbox hold, by their numbers, with the steps their organisation brings a thread back to sort from: what is read
 * of a thread an email joins, before it is brought back (decision 0126).
 */
export const heldOf = async (db: Sql, mailboxId: number, threads: number[]): Promise<(Held & { id: number })[]> =>
  (await db.query<Omit<Held, 'values'> & { id: number; values: string }>(
    `SELECT t.id, t.status, t.status_rule AS "statusRule", t.attributes_json AS values FROM threads t WHERE t.account_id = $1 AND t.id = ANY($2::int[]) ORDER BY t.id`,
    [mailboxId, threads],
  )).map((row) => ({ ...row, id: Number(row.id), values: JSON.parse(row.values) }));

/** Gives the threads an email joined what a line on someone writing again says, where they still hold what was read: wherever a member had put them (decision 0126). Those it changed. */
export const bringBack = (db: Sql, threads: Rewritten[]): Promise<number[]> => rewrite(db, threads, 'true');

/** Gives threads what a rule says of those that stay (decision 0099), where they still hold what it read: those it changed. */
export const giveOnStay = (db: Sql, threads: Rewritten[]): Promise<number[]> => rewrite(db, threads, 'true');

/** Takes back what a rule gave threads, where they still hold what was read of them: those it changed. */
export const takeBackFromRule = (db: Sql, threads: Rewritten[]): Promise<number[]> => rewrite(db, threads, 'true');

/**
 * Has every thread of an organisation start again (decision 0141): it is to sort, as when it was fetched, holds no value, and does
 * not say a rule put it where it stands; and what was written in it until now is no longer what a rule leaves it alone for.
 * What saras archived in its mailbox is no longer known as archived by it: the cases that wanted it so are gone, and it would be
 * put back at the next turn of the clock. A reset asks a mailbox nothing: the email stays where it is.
 */
export const startAgain = async (db: Sql, organizationId: number): Promise<void> =>
  void (await db.run(
    `UPDATE threads t SET attributes_json = '{}', lines_json = '{}', status_rule = NULL, stay_seen = NULL, started_again = now(), status = $2,
            told_place = CASE WHEN t.told_place = 'archive' THEN NULL ELSE t.told_place END, told_alone = NULL,
            stood_since = CASE WHEN t.status = $2 THEN t.stood_since ELSE now() END
      WHERE t.account_id IN (SELECT a.id FROM accounts a WHERE a.org_id = $1)`,
    [organizationId, FIRST_STEP],
  ));
