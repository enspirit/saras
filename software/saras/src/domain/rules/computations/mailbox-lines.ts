// Pure: what becomes of the emails of a thread in their mailbox (decision 0100). Each effect, archived, deleted, is said by
// its cases, the lines `in`: a case holds while the thread stands in the steps it names, for the days or the hours it says if it says some, of
// the threads it speaks of by their first email, as a sorting line does, and that have the values it asks. An effect is wanted when
// one of its cases holds: cases do not rank, they are joined by or. Deleted wins over archived. What is asked of the mailbox is the
// difference between what is wanted and what it was last told: saras says a change, and never reads the mailbox to make it so.
// A thread whose emails its mailbox put in the bin, as is wanted, is forgotten in saras (decision 0132).
// Whether the emails are read is no case's: a member reads them, and their mailbox is told then (decision 0112).
import { STATUS } from '../../../../shared/attribute.ts';
import type { Attribute } from '../../../../shared/attribute.ts';
import { MAILBOX_EFFECTS, MOST_DAYS, MOST_HOURS } from '../../../../shared/rule.ts';
import type { Having, MailboxEffect, StepNamed } from '../../../../shared/rule.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import { metBy, namesSteps } from './sorting-lines.ts';
import type { Answered, Facts, Line } from './sorting-lines.ts';

/** The steps a line names, each once, one at least; refused when it names none, or what is no step nor kind. */
export const stepsNamed = (given: unknown): Verdict<StepNamed[]> => {
  const named = Array.isArray(given) ? [...new Set(given)].sort() : [];
  return named.length && named.every(namesSteps) ? accept(named) : refuse('invalid', 'rules.invalidSteps');
};

/** The days a line says: a whole number of them, one at least. */
export const mayBeDays = (given: unknown): Verdict<number> =>
  typeof given === 'number' && Number.isInteger(given) && given >= 1 && given <= MOST_DAYS ? accept(given) : refuse('invalid', 'rules.invalidDays');

/** The hours a case says instead of days: a whole number of them, one at least, a week at most. */
export const mayBeHours = (given: unknown): Verdict<number> =>
  typeof given === 'number' && Number.isInteger(given) && given >= 1 && given <= MOST_HOURS ? accept(given) : refuse('invalid', 'rules.invalidHours');

const unsaid = (given: unknown): boolean => given === undefined || given === null;

/** How long a case waits: days, hours, or neither, which is as soon as the thread stands there; not both. */
export function mayWait({ afterDays, afterHours }: { afterDays?: unknown; afterHours?: unknown }): Verdict<{ afterDays: number | null; afterHours: number | null }> {
  if (!unsaid(afterDays) && !unsaid(afterHours)) return refuse('invalid', 'rules.invalidHours');
  if (!unsaid(afterHours)) {
    const hours = mayBeHours(afterHours);
    return hours.ok ? accept({ afterDays: null, afterHours: hours.value }) : hours;
  }
  const days = unsaid(afterDays) ? accept(null) : mayBeDays(afterDays);
  return days.ok ? accept({ afterDays: days.value, afterHours: null }) : days;
}

/** A case of an effect: the steps the thread stands in, one at least; for how many days or hours, if it says; and the effect, one of the two. */
export function mayStand(given: { standingIn?: unknown; afterDays?: unknown; afterHours?: unknown; effect?: unknown }): Verdict<Answered> {
  const [steps, wait] = [stepsNamed(given.standingIn), mayWait(given)];
  if (!MAILBOX_EFFECTS.includes(given.effect as MailboxEffect)) return refuse('invalid', 'rules.invalidEffect');
  if (!steps.ok) return steps;
  return wait.ok ? accept({ on: 'in', standingIn: steps.value, ...wait.value, effect: given.effect as MailboxEffect }) : wait;
}

/** The values one attribute is asked to have: some of its own, each once, in order; of a member, whoever is named. */
const valuesOf = (attribute: Attribute | undefined, given: unknown): string[] | null => {
  const named = Array.isArray(given) ? [...new Set(given.filter((value) => typeof value === 'string' && value !== '' && value.length <= 60))].sort() : [];
  const known = attribute && attribute.key !== STATUS && (attribute.kind === 'member' || named.every((value) => attribute.values.some((own) => own.key === value)));
  return known && named.length && Array.isArray(given) && named.length === new Set(given).size ? named : null;
};

/**
 * The values a line asks its threads to have: of attributes of the organisation, not the step, which it names apart; for each,
 * values of its own, one at least. None, when nothing is said. Kept with its attributes in order, so that two lines that ask the
 * same are one.
 */
export function mayHave(given: unknown, attributes: Attribute[]): Verdict<Having | null> {
  if (given === undefined || given === null) return accept(null);
  const entries = typeof given === 'object' ? Object.entries(given).sort(([a], [b]) => a.localeCompare(b)) : [];
  const kept = entries.map(([key, values]) => [key, valuesOf(attributes.find((attribute) => attribute.key === key), values)] as const);
  if (!kept.length) return typeof given === 'object' ? accept(null) : refuse('invalid', 'rules.invalidHaving');
  return kept.every(([, values]) => values) ? accept(Object.fromEntries(kept) as Having) : refuse('invalid', 'rules.invalidHaving');
}

/** Only a line on a thread that stands somewhere for a while, a stay or a case, asks values of it: one that starts has none yet. */
export const noValuesAsked = (having: unknown): Verdict<null> => (having === undefined || having === null ? accept(null) : refuse('invalid', 'rules.invalidHaving'));

/** Whether a thread has the values a line asks: for each attribute it names, one of those listed; a thread without a value for one has none of them. */
export const has = (having: Having | null, values: Record<string, string>): boolean => Object.entries(having ?? {}).every(([key, asked]) => values[key] !== undefined && asked.includes(values[key]));

/** A thread as a case reads it: its first email, the step it stands in, for how many whole hours, and its values, by attribute. */
export type Standing = Facts & { hours: number; values: Record<string, string> };

/** The hours a case waits: those it says, or a day's for each day; none, as soon as the thread stands there. */
export const hoursOf = (line: Pick<Line, 'afterDays' | 'afterHours'>): number => (line.afterDays ?? 0) * 24 + (line.afterHours ?? 0);

/** Where the emails of a thread are, of the places saras puts them: the folder it archives in, or the bin. None: where they arrived. */
export type Place = 'archive' | 'bin';

/** What is wanted of the emails of a thread, or what its mailbox was told: where they are. */
export interface InTheMailbox {
  place: Place | null;
}

/** What the cases want of a thread: each effect one of whose cases holds; in the bin rather than archived, where both are. */
export function wantedBy(lines: Line[], mailbox: number, { hours, values, ...facts }: Standing): InTheMailbox {
  const holding = lines.filter(metBy(mailbox, facts, ['in'])).filter((line) => hoursOf(line) <= hours && has(line.having, values));
  const wanted = new Set(holding.map((line) => line.effect));
  return { place: wanted.has('delete') ? 'bin' : wanted.has('archive') ? 'archive' : null };
}

/** What a mailbox is asked: to archive, to put back in the folder watched, to put in the bin. */
export interface Tell {
  archive: boolean;
  back: boolean;
  trash: boolean;
}

/** What tells apart two looks at a thread: whether emails joined it since it was told (`fresh`), whether the organisation has what it archived put back, and whether the mailbox has where to archive. */
export interface Telling {
  fresh: boolean;
  putsBack: boolean;
  archives: boolean;
}

/**
 * What to ask the mailbox, for what is wanted now and what it was told: only what changed. An email that joined since is told what
 * its thread is. What is in the bin is never taken out; what saras archived is put back when nothing
 * wants it archived any more, if the organisation has it so, and nothing else is: an email its owner archived stays where it is.
 */
export function toTell(wanted: InTheMailbox, told: InTheMailbox, { fresh, putsBack, archives }: Telling): Tell {
  const trash = wanted.place === 'bin' && (told.place !== 'bin' || fresh);
  const archive = archives && wanted.place === 'archive' && (told.place === null || fresh);
  return { archive, trash, back: archives && putsBack && wanted.place === null && told.place === 'archive' };
}

/** What the mailbox was told, once it did what it was asked. */
export const toldOnce = (told: InTheMailbox, tell: Tell): InTheMailbox => ({
  place: tell.trash ? 'bin' : tell.archive ? 'archive' : tell.back ? null : told.place,
});

/** Whether there is something to ask. */
export const tellsSomething = (tell: Tell): boolean => tell.archive || tell.back || tell.trash;

/** Whether saras may forget the thread: its mailbox was told to put its emails in the bin, and that is still what is wanted. */
export const forgotten = (wanted: InTheMailbox, told: InTheMailbox): boolean => wanted.place === 'bin' && told.place === 'bin';

/** The same Message-ID, with or without its angle brackets. */
const sameMessage = (a: string, b: string): boolean => a.replace(/^<|>$/g, '') === b.replace(/^<|>$/g, '');

/**
 * Whether the mailbox did put the emails of a thread in its bin, as it was asked now: one of them landed there, by what it says it
 * moved. Gmail says nothing it moved, and gives TRASH in one call to those it still holds: it is taken at its word. A mailbox that
 * moved none, with no bin or the emails no longer where saras left them, did not: saras keeps the thread (decision 0132).
 */
export const binned = (kind: string, messageIds: string[], relocated: { messageId: string }[]): boolean =>
  kind === 'google' || relocated.some(({ messageId }) => messageIds.some((id) => sameMessage(id, messageId)));
