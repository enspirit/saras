// Pure: what changed in a thread since a moment, as conditions on the emails table: an email of it,
// theirs or ours, written after that moment. Moves between steps, values and drafts are not changes.
import { STEP_KEYS } from '../../../../shared/workflow.ts';
import type { Conditions } from './conditions.ts';

/** That the thread of email `e` holds an email written after the moment given as parameter `n`. */
export const changedSince = (n: number): string => `EXISTS (SELECT 1 FROM emails z WHERE z.thread_ref = e.thread_ref AND z.date > $${n})`;

/** The conditions, one set per step, of the threads that stand in it and changed since a moment: their parameters numbered one set after the other, from `first`. */
export const changedInEachStep = (since: Date, first = 3): Conditions[] =>
  STEP_KEYS.map((step, index) => ({ sql: [`t.status = $${first + 2 * index}`, changedSince(first + 2 * index + 1)], params: [step, since] }));

/** These conditions, and that the thread changed since a moment: its parameter numbered after theirs. */
export const andChangedSince = ({ sql, params }: Conditions, since: Date, first = 3): Conditions =>
  ({ sql: [...sql, changedSince(first + params.length)], params: [...params, since] });
