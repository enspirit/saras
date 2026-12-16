// Pure: the lines on a stay (decision 0099): a line answers a thread that has stood in a step it names for the days it says. It is
// a sorting rule, which gives the thread what it says, the most precise of those it meets speaking, as when a thread starts; or a
// mailbox rule, which asks its mailbox, every line it meets asking. The clock says which lines are due; here, which of them a
// thread meets, by its first email and the values it has.
import { MOST_DAYS } from '../../../../shared/rule.ts';
import type { Gives, MailboxAsk } from '../../../../shared/rule.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import { askedTogether, has, mayAsk, stepsNamed } from './mailbox-lines.ts';
import { byDomain, lineSpeaking, metBy } from './sorting-lines.ts';
import type { Answered, Facts, Line } from './sorting-lines.ts';

/** The days a line says: a whole number of them, one at least. */
const mayBeDays = (given: unknown): Verdict<number> =>
  typeof given === 'number' && Number.isInteger(given) && given >= 1 && given <= MOST_DAYS ? accept(given) : refuse('invalid', 'rules.invalidDays');

/** A line on a stay: the steps the thread stands in, one at least; for how many days; and, of a mailbox rule, what it asks. It names no step reached. */
export function mayStay(given: { standingIn?: unknown; reaching?: unknown; asks?: unknown; afterDays?: unknown }): Verdict<Answered> {
  const [steps, days, asks] = [stepsNamed(given.standingIn), mayBeDays(given.afterDays), given.asks === undefined ? accept(null) : mayAsk(given.asks)];
  if (!steps.ok) return steps;
  if (!steps.value || given.reaching !== undefined) return refuse('invalid', 'rules.invalidSteps');
  if (!days.ok) return days;
  return asks.ok ? accept({ on: 'stay', standingIn: steps.value, reaching: null, asks: asks.value, afterDays: days.value }) : asks;
}

/** A thread that stays, as a line reads it: its first email, the step it stands in, and its values, by attribute. */
export type Staying = Facts & { values: Record<string, string> };

/** What the lines due say of a thread that stays: what the sorting rule gives it, if a line of it speaks, and what the mailbox rules ask. */
export function saidOfStay(due: Line[], mailbox: number, { values, ...facts }: Staying): { gives: Gives | undefined; asks: MailboxAsk[] } {
  const met = due.filter(metBy(mailbox, facts, 'stay')).filter((line) => has(line.having, values));
  const gives = lineSpeaking(byDomain(met.filter((line) => !line.asks)), mailbox, facts, 'stay')?.gives;
  return { gives, asks: askedTogether(met) };
}
