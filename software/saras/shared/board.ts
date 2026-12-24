// A board: a named view of threads, those holding an email its filter keeps. The types of
// tests/operations/specification/boards/types.elo say what TypeScript cannot: how long a text
// may be, that a number names something kept. A request that does not fit them is refused.
import type { ThreadSummary } from './email.ts';

/** One at least. */
export type SomeOf<T> = [T, ...T[]];

/** A list as one of at least one, if it is. */
export const someOf = <T>(list: T[]): SomeOf<T> | undefined => (list.length ? (list as SomeOf<T>) : undefined);

/** What a filter names for the threads that have no value of an attribute of the organisation, where a value's key would be (decision 0145). */
export const NO_VALUE = 'none';

/** Who wrote the newest email of a thread: somebody else, or us. */
export const LAST_WORDS = ['theirs', 'ours'] as const;
export type LastWord = (typeof LAST_WORDS)[number];

/**
 * What a board filters on, as the menu of the filters says it (decision 0115): facts of a thread, never what an email says.
 * Every condition given must hold; within one made of several values, any of them does. A condition that says nothing is
 * not said: no list is empty.
 *   attributes  its values for the attributes of the organisation, by their key: where it stands (`status`), and the
 *               organisation's own (their number); `none` among the values of one of these keeps the threads that have none
 *   mailbox     the mailboxes it is in, each named once
 *   lastWord    who wrote last in it, its newest email: somebody else (`theirs`), or us (`ours`)
 *   drafting    whether a reply waits to be sent in it, written by a member or by the AI: as its card says it
 *   unread      whether one of its emails is unread, for everyone who may use its mailbox; every one is read otherwise (decision 0155)
 */
export interface BoardFilter {
  attributes?: Record<string, SomeOf<string>>;
  mailbox?: SomeOf<number>;
  lastWord?: LastWord;
  drafting?: boolean;
  unread?: boolean;
}

/** Whose turn it is in a thread, as a list of a step is narrowed to it: who wrote last, or that we are writing. */
export type WhoseTurn = Pick<BoardFilter, 'lastWord' | 'drafting'>;

/** The ways a board shows its threads: as a list, each read beside it; or as a kanban, a column per step of the workflow. */
export const BOARD_MODES = ['list', 'kanban'] as const;
export type BoardMode = (typeof BOARD_MODES)[number];

/**
 * How a board splits into sub-boards (decision 0117): one per value of an attribute, after one for the threads that have none of it,
 * while there are some (decision 0145), by its key (`status` for where a thread stands, or the number of one of the organisation's
 * own), or one per mailbox (`mailbox`, decision 0151), each shown as `mode` says. Split by where a thread stands, a sub-board is a list.
 */
export interface BoardSplit {
  attribute: string;
  mode: BoardMode;
}

/** What a board splits by to have a sub-board per mailbox, where it names an attribute otherwise: no key of an attribute is a word (decision 0151). */
export const BY_MAILBOX = 'mailbox';

/** The filter of a sub-board: its board's, with its value: the mailbox of its number, or its value for the attribute the board splits by. */
export const partFilter = (filter: BoardFilter, { attribute }: Pick<BoardSplit, 'attribute'>, value: string): BoardFilter =>
  attribute === BY_MAILBOX ? { ...filter, mailbox: [Number(value)] } : { ...filter, attributes: { ...filter.attributes, [attribute]: [value] } };

/** A sub-board as a member sees it: the value it keeps, by its key; and, as its board says them, how many threads it shows and how many changed. */
export interface BoardPart {
  value: string;
  count?: number;
  changed?: number;
}

/** Since when the boards are asked what changed: a moment, or the member's last visit to each; neither, and nothing is counted. */
export interface BoardsAsked {
  changedSince?: string;
  sinceVisit?: boolean;
}

/** A board as a member sees it. */
export interface Board {
  id: number;
  /** Not blank, trimmed, 80 characters at most. */
  name: string;
  /** Seen by every member of the organisation, each through the mailboxes they may use. */
  shared: boolean;
  /** Whether this member may change or delete it: its owner; for a shared one, the administrators. */
  canManage: boolean;
  /** How it shows its threads, to everyone who sees it. */
  mode: BoardMode;
  filter: BoardFilter;
  /** How many threads it shows this member now, counted with the threads alone: not told of a board that filters on whose turn it is, or on what is read (decision 0116). */
  count?: number;
  /** How many of them changed since the moment asked, or since the member's last visit to it: told only when one was asked, and ended. */
  changed?: number;
  /** How it splits into sub-boards, when it does. */
  split?: BoardSplit;
  /** Its sub-boards, when it splits: one per value of the attribute that its filter keeps, in the order of the attribute; or one per mailbox it keeps that this member may use, by its number. */
  parts?: BoardPart[];
}

/** What a member gives to create or change a board, all of it: a change is said whole. */
export interface BoardGiven {
  name: string;
  shared: boolean;
  mode: BoardMode;
  filter: BoardFilter;
  split?: BoardSplit;
}

/** What a filter being written would show: how many threads, and the most recent of them. */
export interface FilterTried {
  count: number;
  threads: ThreadSummary[];
}
