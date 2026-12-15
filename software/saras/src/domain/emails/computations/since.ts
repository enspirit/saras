// Pure: what changed in a thread since a moment, as conditions on the emails table: an email of it,
// theirs or ours, that came into its mailbox after that moment (its date), and that saras did not
// keep before it: a date ahead of the clock counts no longer than that. Moves between steps, values
// and drafts are not changes (decisions 0082, 0085).
import { STEP_KEYS } from '../../../../shared/workflow.ts';
import type { Conditions } from './conditions.ts';

/** That email `z` came in after the moment given as parameter `n`: dated after it, and kept by saras after it. Said of each date apart, so that an index on one finds them. */
export const cameInSince = (z: string, n: number): string => `(${z}.date > $${n} AND ${z}.created_at > $${n})`;

/** That the thread of email `e` holds an email that came in after the moment given as parameter `n`. */
export const changedSince = (n: number): string => `EXISTS (SELECT 1 FROM emails z WHERE z.thread_ref = e.thread_ref AND ${cameInSince('z', n)})`;

/** The conditions, one set per step, of the threads that stand in it and changed since a moment: their parameters numbered one set after the other, from `first`. */
export const changedInEachStep = (since: Date, first = 3): Conditions[] =>
  STEP_KEYS.map((step, index) => ({ sql: [`t.status = $${first + 2 * index}`, changedSince(first + 2 * index + 1)], params: [step, since] }));

/** These conditions, and that the thread changed since a moment: its parameter numbered after theirs. */
export const andChangedSince = ({ sql, params }: Conditions, since: Date, first = 3): Conditions =>
  ({ sql: [...sql, changedSince(first + params.length)], params: [...params, since] });

/** That the thread of email `e` is one of those that hold an email that came in after a moment, given as parameter `n`: said once for a whole statement, it leaves the rest of the emails unread. */
export const amongChangedSince = (since: Date, n = 3): Conditions =>
  ({ sql: [`e.thread_ref IN (SELECT z.thread_ref FROM emails z WHERE ${cameInSince('z', n)})`], params: [since] });
