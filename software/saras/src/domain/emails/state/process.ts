// State: the process as a member reads it, in one statement. Each thread they may see is read once, from its
// emails: whether one of them meets what is asked, whether one meets it with a reply waiting, when somebody else
// last wrote in it; then, of each step, how many threads meet it, how many hold a reply waiting, how many changed,
// how many stand there whatever is asked; and the most recent threads of each step, each as a list tells it.
import type { Box, ThreadChanges, ThreadSummary } from '../../../../shared/email.ts';
import type { Sql } from '../../../tooling/db.ts';
import { STEP_KEYS } from '../../../../shared/workflow.ts';
import type { Conditions } from '../computations/conditions.ts';
import { cameInSince } from '../computations/since.ts';
import { SIDES } from '../computations/sides.ts';
import type { Actor } from '../../world.ts';
import { SEEN_BY_MEMBER } from './email-summaries.ts';
import { changesAmong } from './changes.ts';
import { THREAD_LINE, threadOfLine } from './threads.ts';
import type { ThreadLine } from './threads.ts';

/** What is asked of the process: the conditions a thread is told by, numbered from $3; the same, of the threads where a reply waits, with the same parameters; the moments changes are counted from. */
export interface ProcessAsked {
  shown: Conditions;
  drafting: string[];
  since?: Date;
  ofMenu?: Date;
  /** How many of the most recent threads of each step are told. */
  perStep: number;
}

/** What one step says: of the threads asked, how many, with a reply waiting, changed; of every thread, how many, changed since the moment of the menu. */
interface StepRow { status: Box; count: number; drafts: number; changed: number; standing: number; moved: number }

interface ProcessRow { steps: StepRow[] | null; threads: ThreadLine[] | null; changes: (ThreadChanges & { id: number })[] | null }

const all = (sql: string[]): string => sql.join(' AND ') || 'TRUE';

/** That a thread `s` holds an email that came in after the moment given as parameter `n`; never, with no moment. */
const changedAfter = (n: number | null): string => (n ? `EXISTS (SELECT 1 FROM emails z WHERE z.thread_ref = s.id AND ${cameInSince('z', n)})` : 'FALSE');

/** Each thread the member may see, once: whether it is told, whether a reply waits in it, when somebody else last wrote in it (when we did, with nobody else). */
const seen = ({ shown, drafting }: ProcessAsked): string => `SELECT t.id, t.status,
    bool_or(${all(shown.sql)}) AS shown, bool_or(${all(drafting)}) AS drafting,
    COALESCE(max(e.date) FILTER (WHERE NOT ${SIDES.ours('e')}), max(e.date)) AS heard
  ${SEEN_BY_MEMBER} GROUP BY t.id`;

/** Of each step: the threads told, those with a reply waiting, those told that changed; every thread, and those that changed since the moment of the menu. */
const steps = (since: number | null, ofMenu: number | null): string => `SELECT status,
    count(*) FILTER (WHERE shown)::int AS count, count(*) FILTER (WHERE drafting)::int AS drafts,
    count(*) FILTER (WHERE shown AND ${changedAfter(since)})::int AS changed,
    count(*)::int AS standing, count(*) FILTER (WHERE ${changedAfter(ofMenu)})::int AS moved
  FROM seen s GROUP BY status`;

/** The most recent threads told of each step, the one somebody else wrote in last first. */
const told = (perStep: number): string => `SELECT id FROM (
    SELECT id, row_number() OVER (PARTITION BY status ORDER BY heard DESC, id DESC) AS place FROM seen WHERE shown) r
  WHERE place <= ${Math.trunc(perStep)}`;

/** The statement, and its parameters: the organisation, the member, those of the conditions, then each moment given. */
function statement(asked: ProcessAsked, { member, organization }: Actor): [string, unknown[]] {
  const params: unknown[] = [organization.id, member.id, ...asked.shown.params];
  const at = (moment?: Date): number | null => (moment ? params.push(moment) : null);
  const [since, ofMenu] = [at(asked.since), at(asked.ofMenu)];
  return [`WITH seen AS (${seen(asked)}), steps AS (${steps(since, ofMenu)}), told AS (${told(asked.perStep)})
    SELECT (SELECT json_agg(steps) FROM steps) AS steps,
      (SELECT json_agg(l) FROM (${THREAD_LINE} WHERE t.id IN (SELECT id FROM told)) l) AS threads,
      ${since ? `(SELECT json_agg(c) FROM (${changesAmong('IN (SELECT id FROM told)', since)}) c)` : 'NULL'} AS changes`, params];
}

/** The order a process tells its threads in: a step after the other, in the order of the workflow; in each, the one somebody else wrote in last first. */
const inOrder = (one: ThreadSummary, other: ThreadSummary): number =>
  STEP_KEYS.indexOf(one.status as Box) - STEP_KEYS.indexOf(other.status as Box) || other.date.localeCompare(one.date) || other.id - one.id;

/** How many of each step, as one column of the steps says it. */
const perStep = (rows: StepRow[], column: keyof Omit<StepRow, 'status'>): Record<Box, number> =>
  Object.fromEntries(STEP_KEYS.map((step) => [step, rows.find((row) => row.status === step)?.[column] ?? 0])) as Record<Box, number>;

/** The threads told, each with what changed in it since the moment of the threads, when one is asked. */
function threadsOf(row: ProcessRow): ThreadSummary[] {
  const changes = new Map((row.changes ?? []).map(({ id, ...changed }) => [id, changed]));
  return (row.threads ?? []).map(threadOfLine).filter((t) => (STEP_KEYS as readonly string[]).includes(t.status)).map((t) => (changes.has(t.id) ? { ...t, changes: changes.get(t.id) } : t)).sort(inOrder);
}

/** The process as asked: the threads of each step and what each step counts; what the menu says of each step, whatever is asked. */
export async function processRead(db: Sql, actor: Actor, asked: ProcessAsked) {
  const row = (await db.one<ProcessRow>(...statement(asked, actor)))!;
  const rows = (row.steps ?? []).filter((step) => (STEP_KEYS as readonly string[]).includes(step.status));
  const counts = perStep(rows, 'count');
  const drafts = rows.reduce((sum, step) => sum + step.drafts, 0);
  return {
    threads: threadsOf(row), counts, drafts, ...(asked.since ? { changed: perStep(rows, 'changed') } : {}),
    steps: { counts: perStep(rows, 'standing'), ...(asked.ofMenu ? { changed: perStep(rows, 'moved') } : {}) },
  };
}
