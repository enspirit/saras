// Pure: the mailbox rules (decision 0098), the lines that answer a move: from the steps a line names to those it names, any where it
// names none, of the threads it speaks of, by their first email, as a sorting line does. Such a line gives the thread nothing: it
// asks its mailbox, to mark its emails read, archive them, put them back, or delete them. Every line a move meets asks; none ranks
// before another.
import { STATUS } from '../../../../shared/attribute.ts';
import type { Attribute } from '../../../../shared/attribute.ts';
import { MAILBOX_ASKS } from '../../../../shared/rule.ts';
import type { Having, MailboxAsk, StepNamed } from '../../../../shared/rule.ts';
import { isStep } from '../../../../shared/workflow.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import { metBy, namesSteps, standsIn } from './sorting-lines.ts';
import type { Answered, Facts, Line } from './sorting-lines.ts';

/** The steps a line names, each once: any, when it says none; refused when it names what is no step nor kind. */
export const stepsNamed = (given: unknown): Verdict<StepNamed[] | null> => {
  if (given === undefined || given === null) return accept(null);
  const named = Array.isArray(given) ? [...new Set(given)].sort() : [null];
  if (!named.every(namesSteps)) return refuse('invalid', 'rules.invalidSteps');
  return accept(named.length ? named : null);
};

/** Where a line asks the emails to be put, the one that is said before the others where lines ask several: they are in one place. */
const PLACES: MailboxAsk[] = ['delete', 'archive', 'back'];

/** What a line asks of the mailbox: one thing at least, each once, and one place at most. */
export const mayAsk = (given: unknown): Verdict<MailboxAsk[]> => {
  const asks = Array.isArray(given) ? MAILBOX_ASKS.filter((ask) => given.includes(ask)) : [];
  const known = Array.isArray(given) && given.every((ask) => MAILBOX_ASKS.includes(ask));
  if (!known || !asks.length || asks.filter((ask) => PLACES.includes(ask)).length > 1) return refuse('invalid', 'rules.invalidAsks');
  return accept(asks);
};

/** All that lines ask, together: each thing once, and of the places they name, the first of deleted, archived, put back. */
export function askedTogether(lines: Line[]): MailboxAsk[] {
  const asked = new Set(lines.flatMap((line) => line.asks ?? []));
  const place = PLACES.find((ask) => asked.has(ask));
  return MAILBOX_ASKS.filter((ask) => asked.has(ask) && (!PLACES.includes(ask) || ask === place));
}

/** A line on a move: the steps it leaves, those it reaches, and what it asks. */
export function mayMove(given: { standingIn?: unknown; reaching?: unknown; asks?: unknown; afterDays?: unknown }): Verdict<Answered> {
  if (given.afterDays !== undefined) return refuse('invalid', 'rules.invalidDays');
  const [from, to, asks] = [stepsNamed(given.standingIn), stepsNamed(given.reaching), mayAsk(given.asks)];
  if (!from.ok) return from;
  if (!to.ok) return to;
  return asks.ok ? accept({ on: 'move', standingIn: from.value, reaching: to.value, asks: asks.value, afterDays: null }) : asks;
}

/** The values one attribute is asked to have: some of its own, each once, in order; of a member, whoever is named. */
const valuesOf = (attribute: Attribute | undefined, given: unknown): string[] | null => {
  const named = Array.isArray(given) ? [...new Set(given.filter((value) => typeof value === 'string' && value !== '' && value.length <= 60))].sort() : [];
  const known = attribute && attribute.key !== STATUS && (attribute.kind === 'member' || named.every((value) => attribute.values.some((own) => own.key === value)));
  return known && named.length && Array.isArray(given) && named.length === new Set(given).size ? named : null;
};

/**
 * The values a line on a move asks its threads to have: of attributes of the organisation, not the step, which the move says; for
 * each, values of its own, one at least. None, when nothing is said. Kept with its attributes in order, so that two lines that ask
 * the same are one.
 */
export function mayHave(given: unknown, attributes: Attribute[]): Verdict<Having | null> {
  if (given === undefined || given === null) return accept(null);
  const entries = typeof given === 'object' ? Object.entries(given).sort(([a], [b]) => a.localeCompare(b)) : [];
  const kept = entries.map(([key, values]) => [key, valuesOf(attributes.find((attribute) => attribute.key === key), values)] as const);
  if (!kept.length) return typeof given === 'object' ? accept(null) : refuse('invalid', 'rules.invalidHaving');
  return kept.every(([, values]) => values) ? accept(Object.fromEntries(kept) as Having) : refuse('invalid', 'rules.invalidHaving');
}

/** A move of a thread, as a line reads it: who began it, its subject, whether it is a newsletter; the step its mailbox knew it in, where it stands, and its values, by attribute. */
export type Moved = Omit<Facts, 'status'> & { from: string; to: string; values: Record<string, string> };

/** Whether a thread has the values a line asks: for each attribute it names, one of those listed; a thread without a value for one has none of them. */
export const has = (having: Having | null, values: Record<string, string>): boolean => Object.entries(having ?? {}).every(([key, asked]) => values[key] !== undefined && asked.includes(values[key]));

/**
 * What the move of a thread asks of its mailbox: all that the lines it meets ask. Nothing, of a step saras does not know.
 */
export function askedBy(lines: Line[], mailbox: number, { from, to, values, ...facts }: Moved): MailboxAsk[] {
  if (!isStep(from) || !isStep(to)) return [];
  const met = lines.filter(metBy(mailbox, { ...facts, status: from }, 'move')).filter((line) => (line.reaching === null || standsIn(line.reaching, to)) && has(line.having, values));
  return askedTogether(met);
}

/** Only a line on a move or on a stay asks values of its thread: a thread that starts has none yet. */
export const onlyOfAMove = (having: unknown): Verdict<null> => (having === undefined || having === null ? accept(null) : refuse('invalid', 'rules.invalidHaving'));
