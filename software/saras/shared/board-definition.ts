// What a screen of threads is, said as data. Every list of threads is a board: one a member kept (board.ts), or one the
// workflow gives (workflow.ts): a step, or every step at once, the process. Which threads it shows, how it shows them, what a member
// does from it and what its cards say are read from its definition, and from nowhere else (decision 0057).
import { STATUS } from './attribute.ts';
import { partFilter } from './board.ts';
import type { Board, BoardFilter, BoardMode, LastWord } from './board.ts';
import { STEPS, replies, replyableFrom } from './workflow.ts';
import type { Step, StepKey } from './workflow.ts';

/** Where a definition comes from: a board a member kept, by its number, or one of its sub-boards, by its value (decision 0117); or the workflow, by one of its steps, or every step at once. */
export type BoardOrigin = { board: number; part?: string } | { step: StepKey | 'all' };

/** What a member does from a board. Moving a thread from a step to another is theirs wherever they read it. */
export interface BoardBehavior {
  /** Whether a reply is written from it; where not, its threads are only moved. The step of a thread still has its say (`repliesAt`). */
  reply: boolean;
  /** Whether several of its threads are ticked, to act on them at once. */
  bulk: boolean;
}

/** What a board shows of its threads. */
export interface BoardDisplay {
  /** The attributes whose values a card shows: every one of the organisation's own (`all`), or those named by their key; none, when the list is empty. */
  cardAttributes: 'all' | string[];
}

/** A board, as data: where it comes from, the threads it shows, the way it shows them, what is done from it and what its cards say. */
export interface BoardDefinition {
  origin: BoardOrigin;
  filter: BoardFilter;
  mode: BoardMode;
  behavior: BoardBehavior;
  display: BoardDisplay;
}

/** What a board shows on its cards until its definition says otherwise. */
const EVERY_ATTRIBUTE: BoardDisplay = { cardAttributes: 'all' };

/** The definition of a board a member kept: its filter and its mode are theirs; a reply is written from it, and its threads are ticked. */
export const definitionOfBoard = ({ id, filter, mode }: Pick<Board, 'id' | 'filter' | 'mode'>): BoardDefinition => ({
  origin: { board: id },
  filter,
  mode,
  behavior: { reply: true, bulk: true },
  display: EVERY_ATTRIBUTE,
});

/** The definition of a sub-board of a board a member kept: the board's filter with the value it keeps, shown as the board says of its sub-boards (decision 0117). */
export const definitionOfPart = ({ id, filter, split }: Pick<Board, 'id' | 'filter' | 'split'>, value: string): BoardDefinition => ({
  origin: { board: id, part: value },
  filter: split ? partFilter(filter, split, value) : filter,
  mode: split?.mode ?? 'list',
  behavior: { reply: true, bulk: true },
  display: EVERY_ATTRIBUTE,
});

/** The definition the workflow gives for one of its steps: the threads that stand in it, as a list unless a member sees it as a kanban, of those a member filters it on, when they do; a reply is written from it when the step says so, and its threads are ticked. */
export const definitionOfStep = (step: Step, filter: BoardFilter = {}, mode: BoardMode = 'list'): BoardDefinition => ({
  origin: { step: step.key },
  filter: { ...filter, attributes: { ...filter.attributes, [STATUS]: [step.key] } },
  mode,
  behavior: { reply: replies(step), bulk: true },
  display: EVERY_ATTRIBUTE,
});

/**
 * The definition the workflow gives for every step at once, the process: a kanban, a column per step, of the threads the filter
 * a member says there keeps, every one until they say one. As a list where the member chose to see it so (decision 0110), and
 * searched, as a kanban is not searched: where a search goes beyond the step it was made in. As a list, its threads are ticked.
 */
export const definitionOfEveryStep = (list = false, filter: BoardFilter = {}, steps: Step[] = STEPS): BoardDefinition => ({
  origin: { step: 'all' },
  filter,
  mode: list ? 'list' : 'kanban',
  behavior: { reply: steps.some(replies), bulk: true },
  display: EVERY_ATTRIBUTE,
});

/** Whether two definitions come from the same place. */
export const sameOrigin = (one: BoardOrigin | null, other: BoardOrigin | null): boolean =>
  Boolean(one && other) && JSON.stringify(one) === JSON.stringify(other);

/** Whether the filter of a board keeps the threads that stand in a step: every step, unless it names those it keeps. */
export const keepsStep = ({ filter }: Pick<BoardDefinition, 'filter'>, step: StepKey): boolean =>
  !filter.attributes?.[STATUS] || filter.attributes[STATUS].includes(step);

/** Whether a reply is written, from this board, to a thread that stands in this step: the board must let one be, and so must the step. */
export const repliesAt = ({ behavior }: BoardDefinition, status: unknown): boolean => behavior.reply && replyableFrom(status);

/**
 * The attributes whose values the cards of a board show, in the order the organisation has them: its own, every one of
 * them or those the board names; "Stands in" when the board names it, and not otherwise. Not one its filter keeps a single
 * value of: every card would say that value alike.
 */
export const attributesOnCards = <A extends { key: string; system: boolean }>({ display: { cardAttributes }, filter }: Pick<BoardDefinition, 'display' | 'filter'>, attributes: A[]): A[] =>
  attributes.filter((attribute) => (cardAttributes === 'all' ? !attribute.system : cardAttributes.includes(attribute.key)) && filter.attributes?.[attribute.key]?.length !== 1);

/**
 * The mailboxes the cards of a board may be in, among those a member sees: those its filter keeps, or every one. A card names
 * its mailbox among them, and none does when there is one: every card would say it alike.
 */
export const mailboxesOnCards = <M extends { id: number }>({ filter }: Pick<BoardDefinition, 'filter'>, mailboxes: M[]): M[] =>
  filter.mailbox ? mailboxes.filter((mailbox) => filter.mailbox?.includes(mailbox.id)) : mailboxes;

/** Whether a value of an attribute, by their keys, is one that only what nobody wrote by hand is given. */
export type ToMachinesOnly = (key: string, value: string) => boolean;

/**
 * Who wrote last, when every card of a board would say it alike, which none then says: its filter keeps who did; or it keeps
 * only what nobody wrote by hand, newsletters and what a machine sent, whose cards would all say they wrote last, but where
 * we answered. That is a condition on an attribute of the organisation each of whose values only such emails are given.
 */
export function lastWordOnEveryCard({ filter }: Pick<BoardDefinition, 'filter'>, toMachinesOnly: ToMachinesOnly): LastWord | undefined {
  if (filter.lastWord) return filter.lastWord;
  const conditions = Object.entries(filter.attributes ?? {}).filter(([key]) => key !== STATUS);
  return conditions.some(([key, values]) => values.every((value) => toMachinesOnly(key, value))) ? 'theirs' : undefined;
}
