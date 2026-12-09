// Pure: the boxes a member sees their emails in, one per step of the workflow.
import { FIRST_STEP, STEP_KEYS, isStep } from '../../../../shared/workflow.ts';
import type { Box, EmailStatus } from '../../../../shared/email.ts';

/** The box asked for; the first step when it is not one. */
export const boxOf = (box: unknown): Box => (isStep(box) ? box : FIRST_STEP);

/** How many threads each box holds, from how many stand in each step. */
export function countsPerBox(perStatus: { status: EmailStatus; n: number }[]): Record<Box, number> {
  const counts = Object.fromEntries(STEP_KEYS.map((key) => [key, 0])) as Record<Box, number>;
  for (const { status, n } of perStatus) counts[status] += n;
  return counts;
}
