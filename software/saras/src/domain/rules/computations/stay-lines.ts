// Pure: the lines on a stay (decision 0099): a line answers a thread that has stood in a step it names for the days it says, and
// gives it what it says, the most precise of those it meets speaking, as when a thread starts. The clock says which lines are due;
// here, which of them a thread meets, by its first email and the values it has.
import type { Gives } from '../../../../shared/rule.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import { has, mayBeDays, stepsNamed } from './mailbox-lines.ts';
import { byDomain, lineSpeaking, metBy } from './sorting-lines.ts';
import type { Answered, Facts, Line } from './sorting-lines.ts';

/** A line on a stay: the steps the thread stands in, one at least, and for how many days. */
export function mayStay(given: { standingIn?: unknown; afterDays?: unknown; afterHours?: unknown }): Verdict<Answered> {
  const [steps, days] = [stepsNamed(given.standingIn), given.afterHours === undefined ? mayBeDays(given.afterDays) : refuse('invalid', 'rules.invalidHours')];
  if (!steps.ok) return steps;
  return days.ok ? accept({ on: 'stay', standingIn: steps.value, afterDays: days.value, afterHours: null, effect: null }) : days;
}

/** A thread that stays, as a line reads it: its first email, the step it stands in, and its values, by attribute. */
export type Staying = Facts & { values: Record<string, string> };

/** What the lines due give a thread that stays: what the most precise of those it meets says; nothing, when it meets none. */
export const givenOnStay = (due: Line[], mailbox: number, { values, ...facts }: Staying): Gives | undefined =>
  lineSpeaking(byDomain(due.filter((line) => has(line.having, values))), mailbox, facts, ['stay'])?.gives;
