// Pure: the mailbox rules (decision 0098), the lines that answer a move: from the steps a line names to those it names, any where it
// names none, of the threads it speaks of, by their first email, as a sorting line does. Such a line gives the thread nothing: it
// asks its mailbox, to mark its emails read, archive them, or put them back. Every line a move meets asks; none ranks before another.
import { MAILBOX_ASKS } from '../../../../shared/rule.ts';
import type { MailboxAsk, StepNamed } from '../../../../shared/rule.ts';
import { isStep } from '../../../../shared/workflow.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import { metBy, namesSteps, standsIn } from './sorting-lines.ts';
import type { Answered, Facts, Line } from './sorting-lines.ts';

/** The steps a line on a move names, each once: any, when it says none; refused when it names what is no step nor kind. */
const stepsNamed = (given: unknown): Verdict<StepNamed[] | null> => {
  if (given === undefined || given === null) return accept(null);
  const named = Array.isArray(given) ? [...new Set(given)].sort() : [null];
  if (!named.every(namesSteps)) return refuse('invalid', 'rules.invalidSteps');
  return accept(named.length ? named : null);
};

/** What a line asks of the mailbox: one of the three at least, each once, and not both to archive and to put back. */
export const mayAsk = (given: unknown): Verdict<MailboxAsk[]> => {
  const asks = Array.isArray(given) ? MAILBOX_ASKS.filter((ask) => given.includes(ask)) : [];
  const known = Array.isArray(given) && given.every((ask) => MAILBOX_ASKS.includes(ask));
  if (!known || !asks.length || (asks.includes('archive') && asks.includes('back'))) return refuse('invalid', 'rules.invalidAsks');
  return accept(asks);
};

/** A line on a move: the steps it leaves, those it reaches, and what it asks. */
export function mayMove(given: { standingIn?: unknown; reaching?: unknown; asks?: unknown }): Verdict<Answered> {
  const [from, to, asks] = [stepsNamed(given.standingIn), stepsNamed(given.reaching), mayAsk(given.asks)];
  if (!from.ok) return from;
  if (!to.ok) return to;
  return asks.ok ? accept({ on: 'move', standingIn: from.value, reaching: to.value, asks: asks.value }) : asks;
}

/** A move of a thread, as a line reads it: who began it, its subject, whether it is a newsletter; the step its mailbox knew it in, and where it stands. */
export type Moved = Omit<Facts, 'status'> & { from: string; to: string };

/**
 * What the move of a thread asks of its mailbox: all that the lines it meets ask. Archiving is said before putting back, where two
 * lines ask both: it cannot do both. Nothing, of a step saras does not know.
 */
export function askedBy(lines: Line[], mailbox: number, { from, to, ...facts }: Moved): MailboxAsk[] {
  if (!isStep(from) || !isStep(to)) return [];
  const met = lines.filter(metBy(mailbox, { ...facts, status: from }, 'move')).filter((line) => line.reaching === null || standsIn(line.reaching, to));
  const asked = new Set(met.flatMap((line) => line.asks ?? []));
  return MAILBOX_ASKS.filter((ask) => asked.has(ask) && !(ask === 'back' && asked.has('archive')));
}
