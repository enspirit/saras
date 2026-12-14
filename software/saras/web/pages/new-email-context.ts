// What a new email begins with, said by the board it is written on (decision 0075): a member writes one while looking at some
// conversations, and the thread it begins belongs with them. The filter of the board says the step it stands in, the values it has
// and the mailbox it leaves from, so that the thread shows on that board once the email left. A draft kept says its own, and the
// same filter says which boards show it meanwhile.

import { STATUS } from '../../shared/attribute.ts';
import type { ValueOfEmail } from '../../shared/attribute.ts';
import type { BoardFilter, ReversibleConditions } from '../../shared/board.ts';
import { FIRST_STEP, isStep } from '../../shared/workflow.ts';

/** What a new email begins with: the step of its thread, the values it has, and the mailbox it leaves from. */
export interface BegunWith {
  step: string;
  attributes: Record<string, ValueOfEmail>;
  mailboxId: number;
}

/** What a draft kept says of the same. */
type Kept = Partial<BegunWith> | null;

/** The values a filter asks for, but where a thread stands: of several it accepts for an attribute, the first. */
const valuesOf = ({ attributes = {} }: BoardFilter): Record<string, ValueOfEmail> =>
  Object.fromEntries(Object.entries(attributes).filter(([key]) => key !== STATUS).map(([key, [value]]) => [key, { value }]));

/** The step a new email begins in: the one asked for, a column of a kanban; else the draft's; else the first the board keeps; else the first of the workflow. */
const stepOf = (asked: string | null, kept: Kept, filter: BoardFilter): string =>
  [asked, kept?.step, filter.attributes?.[STATUS]?.[0]].find(isStep) ?? FIRST_STEP;

/** The mailbox it leaves from, among those the member may use (one at least): the draft's, else the first the board keeps, else their first. */
const mailboxOf = (kept: Kept, filter: BoardFilter, usable: number[]): number =>
  [kept?.mailboxId, ...(filter.mailbox ?? [])].find((id) => id !== undefined && usable.includes(id)) ?? usable[0]!;

/** What a new email written on a board begins with: a draft kept goes on as it was, but for a step asked for. */
export const begunWith = (filter: BoardFilter, asked: string | null, usable: number[], kept: Kept = null): BegunWith => ({
  step: stepOf(asked, kept, filter),
  attributes: kept?.attributes ?? valuesOf(filter),
  mailboxId: mailboxOf(kept, filter, usable),
});

/** What a filter is asked of a new email: where its thread begins, the values it begins with, and the mailbox it leaves from. */
export type Begins = BegunWith;

const valueOf = (n: Begins, key: string): string | undefined => (key === STATUS ? n.step : n.attributes[key]?.value);

/** Whether it is what these conditions say, of those a new email can be asked: its values, and its mailbox. */
const holds = ({ attributes = {}, mailbox }: ReversibleConditions, n: Begins, every: boolean): boolean => {
  const said = [...Object.entries(attributes).map(([key, accepted]) => (accepted as string[]).includes(valueOf(n, key) ?? '')), ...(mailbox ? [mailbox.includes(n.mailboxId)] : [])];
  return every ? said.every(Boolean) : said.some(Boolean);
};

/** What a filter may say that is decided here, or said of an email received and not asked. */
const KNOWN = ['attributes', 'mailbox', 'from', 'keywords', 'received', 'attachment', 'lastWord', 'drafting', 'except'];

/** Whether a filter says nothing this page does not know: a kind of condition added since would show a new email where its thread will not be. */
const known = (filter: BoardFilter): boolean => [...Object.keys(filter), ...Object.keys(filter.except ?? {})].every((kind) => KNOWN.includes(kind));

/**
 * Whether a board shows a new email among its conversations: the thread it begins would stand there, by its step, its values and its
 * mailbox. What a filter says of an email received (its sender, its words, its age, who wrote last, whether a reply is being written) is not asked of one that is not sent yet.
 * A filter that says something else, which this function was not taught, shows none.
 */
export const standsOn = (filter: BoardFilter, n: Begins): boolean => known(filter) && holds(filter, n, true) && !(filter.except && holds(filter.except, n, false));
