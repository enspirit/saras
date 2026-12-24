// State: the threads that rest (decisions 0099, 0126). A thread notes since when it stands where it does (a trigger writes it at every
// move) and when its last email came, and when the lines on a stay last read it. Here the threads a line on a stay is due for are read,
// with what a rule reads of them and which lines are due: those whose days have passed since the thread last had something, an email
// or a move, and that did not read it yet, either because their day came since, or because they were written since. Then they are
// noted as read.
import { isMachine } from '../../../../shared/machine.ts';
import { isNewsletter } from '../../../../shared/rule.ts';
import { STEPS } from '../../../../shared/workflow.ts';
import type { Sql } from '../../../tooling/db.ts';
import type { Held } from '../../rules/computations/given.ts';
import { FIRST, QUIET, RECIPIENTS } from './standing.ts';

/** A thread lines on a stay are due for: what it holds, its first email as a rule reads it, the lines due, and when it was read, as the database says it. */
export interface Stayed extends Held {
  thread: number;
  mailbox: number;
  fromAddr: string;
  subject: string;
  recipients: string[];
  newsletter: boolean;
  machine: boolean;
  due: number[];
  seen: string;
}

/** The kind of each step, by its key: a line names a step by either. */
const KINDS = JSON.stringify(Object.fromEntries(STEPS.map(({ key, kind }) => [key, kind])));
/** When a line `l` is due for a thread `t`: its days after the thread last had something (decision 0126). */
const DUE = `${QUIET} + make_interval(days => l.after_days)`;
const LINES_DUE = `SELECT array_agg(l.id ORDER BY l.id) AS due FROM sorting_lines l
  WHERE l.org_id = a.org_id AND l.on_event = 'stay' AND (l.account_id IS NULL OR l.account_id = a.id)
    AND (t.status = ANY(l.standing_in) OR $2::jsonb ->> t.status = ANY(l.standing_in))
    AND ${DUE} <= now() AND (t.stay_seen IS NULL OR ${DUE} > t.stay_seen OR l.written_at > t.stay_seen)`;

type Row = Omit<Stayed, 'values' | 'newsletter' | 'machine'> & { values: string; headers: string };

/** The threads lines on a stay are due for, those that stand the longest first: `limit` at most. */
export const staying = async (db: Sql, limit: number): Promise<Stayed[]> =>
  (await db.query<Row>(
    `SELECT t.id AS thread, t.account_id AS mailbox, t.status, t.status_rule AS "statusRule", t.attributes_json AS values, now()::text AS seen, d.due,
            f.from_addr AS "fromAddr", f.subject, ${RECIPIENTS}, f.headers_json AS headers
     FROM threads t JOIN accounts a ON a.id = t.account_id AND a.org_id IN (SELECT s.org_id FROM sorting_lines s WHERE s.on_event = 'stay')
     JOIN LATERAL (${LINES_DUE}) d ON d.due IS NOT NULL ${FIRST}
     ORDER BY ${QUIET}, t.id LIMIT $1`,
    [limit, KINDS],
  )).map(({ headers, ...row }) => ({ ...row, due: row.due.map(Number), newsletter: isNewsletter(JSON.parse(headers || '{}')), machine: isMachine(JSON.parse(headers || '{}'), row.fromAddr), values: JSON.parse(row.values || '{}') }));

/** Threads the lines due read, as of then: the same lines read them no more, where they stand. */
export const staySeen = async (db: Sql, threads: number[], seen: string): Promise<void> =>
  void (await db.run('UPDATE threads SET stay_seen = $2::timestamptz WHERE id = ANY($1::int[])', [threads, seen]));
