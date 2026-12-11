// The server's own clock: what it does on its own, each job every so often. When a job is
// next due is kept in the database (scheduled_tasks), and taking its turn is one statement:
// of all the servers on one database a single one runs it, and a server that starts again
// does not start the count again.
import type { Db } from './db.ts';
import { errorMessage } from './errors.ts';
import { log } from './log.ts';
import { span } from './events.ts';

/** An interval as a reader says it: `10 min`, `1 h`, `15 s`. The clock keeps an interval, not a time of day: a job is due one interval after its last turn. */
export const intervalOf = (seconds: number): string =>
  seconds % 3_600 === 0 && seconds > 0 ? `${seconds / 3_600} h` : seconds % 60 === 0 && seconds > 0 ? `${seconds / 60} min` : `${seconds} s`;

export interface Job {
  name: string;
  everySeconds: number;
  run: () => Promise<unknown>;
}

// The next turn follows from the one that was due, not from when it was taken: no drift.
// After a long absence it follows from now: the turns missed are not caught up. A job
// never seen is due at once.
const TAKE_TURN = `
  INSERT INTO scheduled_tasks (name, next_run_at) VALUES ($1, now() + make_interval(secs => $2))
  ON CONFLICT (name) DO UPDATE
    SET next_run_at = CASE WHEN scheduled_tasks.next_run_at + make_interval(secs => $2) > now()
                           THEN scheduled_tasks.next_run_at + make_interval(secs => $2)
                           ELSE now() + make_interval(secs => $2) END
    WHERE scheduled_tasks.next_run_at <= now()
  RETURNING name`;

/** Whether the job is due and this server is the one to run it. */
export const takesTurn = async (db: Db, job: Job): Promise<boolean> => (await db.query(TAKE_TURN, [job.name, job.everySeconds])).length > 0;

/** Runs the job if its turn is this server's, and says how long it took. */
async function inTurn(db: Db, job: Job): Promise<void> {
  // A job that failed is told by its own `job.ended` line, and waits for its next turn: the failure is not thrown on.
  const due = await takesTurn(db, job).catch((e: unknown) => (log.error('clock.failed', { job: job.name, error: errorMessage(e) }), false));
  if (due) await span('job', { job: job.name, every: intervalOf(job.everySeconds) }, () => job.run(), 'debug', 'error').catch(() => {});
}

// Asked for, a run is a turn taken now, whatever the clock had due: one statement, so that the asks
// of several servers at once queue on the row, and each takes its turn after the one before.
const TAKE_NOW = `
  INSERT INTO scheduled_tasks (name, next_run_at) VALUES ($1, now() + make_interval(secs => $2))
  ON CONFLICT (name) DO UPDATE SET next_run_at = now() + make_interval(secs => $2)
  RETURNING name`;

/**
 * Runs the job now, because it was asked for: a turn taken at once, then the job. What fails is
 * not caught: whoever asked for it is told. Not the clock's turn: the next one follows from now.
 */
export async function runNow(db: Db, job: Job): Promise<void> {
  await db.query(TAKE_NOW, [job.name, job.everySeconds]);
  await span('job', { job: job.name, every: intervalOf(job.everySeconds), asked: true }, () => job.run(), 'debug', 'error');
}

/** Runs each job whose turn this server took. What fails is logged, and waits for its next turn. */
export async function tick(db: Db, jobs: Job[]): Promise<void> {
  for (const job of jobs) {
    await inTurn(db, job);
  }
}

/** Looks at what is due now, then again and again, each look once the one before is over. Returns what stops it. */
export function startClock(db: Db, jobs: Job[], everyMs = 30_000): () => void {
  let timer: NodeJS.Timeout | undefined;
  let stopped = false;
  const look = async (): Promise<void> => {
    await tick(db, jobs);
    if (!stopped) timer = setTimeout(() => void look(), everyMs);
  };
  void look();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
