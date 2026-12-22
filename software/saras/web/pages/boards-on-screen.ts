// A board as a screen meets it: its definition (shared/board-definition.ts), which says what the screen does, and what
// the menu and the screen say of it. One the workflow gives is named after its step; one a member kept, by that member.

import { attributesOnCards, lastWordOnEveryCard, mailboxesOnCards, definitionOfBoard, definitionOfEveryStep, definitionOfPart, definitionOfStep, repliesAt } from '../../shared/board-definition.ts';
import type { BoardDefinition } from '../../shared/board-definition.ts';
import type { Attribute } from '../../shared/attribute.ts';
import { BY_MAILBOX, NO_VALUE } from '../../shared/board.ts';
import type { Board, BoardFilter, BoardMode, BoardPart, WhoseTurn } from '../../shared/board.ts';
import type { View } from '../../shared/email.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { STEPS, stepOf } from '../../shared/workflow.ts';
import { STATUS } from '../../shared/attribute.ts';
import { givenToMachinesOnly } from '../../shared/rule.ts';
import type { Step, StepKey } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
import { session } from '../session.ts';
import type { IconName } from '../ui/atoms/icon.ts';
import type { Tone } from '../ui/atoms/value-chip.ts';
import { valueLabel } from './attribute-names.ts';
import { shortAmong } from './short-name.ts';
import { NEW, boardHref } from './board-addresses.ts';
import { filterSaidBy } from './process-filter.ts';
import type { ReadFrom } from './thread-shown.ts';
import type { Forwarding } from './forwarding.ts';
import { begunWith } from './new-email-context.ts';
import type { Among } from './thread-entry.ts';

/** A board on screen: what it is, and what is said of it. */
export interface BoardOnScreen {
  definition: BoardDefinition;
  title: string;
  /** What the menu calls it, where that is shorter than its title: a sub-board, by its value alone, under its board. */
  label?: string;
  icon: IconName;
  /** Of a sub-board, the colour of the value it keeps, which the menu shows in the place of its icon. */
  tone?: Tone;
  /** Of the sub-board of what has no value: the menu says its name in italics. */
  absent?: boolean;
  /** How many threads it shows this member, unsearched. */
  count: number;
  /** How many of its threads, whose turn it is aside, hold a reply waiting, where the server said it. */
  drafts?: number;
  /** What it says when it shows none. */
  emptyText: string;
  /** What it is for, said while none of its threads is open. */
  about?: string;
  /** Whether this member may change what it is: one they kept, or one they manage. */
  canManage: boolean;
  /** Of a board a member kept, the board as kept: its filter, which the one on screen may narrow or widen. */
  kept?: Board;
}

/** How many threads stand in each step, as far as known. */
export type Counts = Partial<Record<StepKey, number>>;

/** What is said of the board of each step: translation keys of its name, of what it says when empty, and of what it is for. */
const WORDS: Record<StepKey, { label: string; empty: string; about: string }> = {
  sort: { label: 'box.sort.label', empty: 'box.sort.empty', about: 'box.sort.about' },
  ours: { label: 'box.ours.label', empty: 'box.ours.empty', about: 'box.ours.about' },
  waiting: { label: 'box.waiting.label', empty: 'box.waiting.empty', about: 'box.waiting.about' },
  closed: { label: 'box.closed.label', empty: 'box.closed.empty', about: 'box.closed.about' },
  dropped: { label: 'box.dropped.label', empty: 'box.dropped.empty', about: 'box.dropped.about' },
};

/** The glyph of a board a member kept, by the way it shows its threads: in the menu, and on the board itself. */
export const iconOfBoard = ({ mode }: { mode: BoardMode }): IconName => (mode === 'kanban' ? 'kanban' : 'list');

/** The board the workflow gives for one of its steps, which holds `count` threads. */
export const boardOfStep = (step: Step, count = 0, filter: BoardFilter = {}, mode: BoardMode = 'list'): BoardOnScreen => ({
  definition: definitionOfStep(step, filter, mode),
  title: t(WORDS[step.key].label),
  icon: step.icon as IconName,
  count,
  emptyText: t(WORDS[step.key].empty),
  about: t(WORDS[step.key].about),
  canManage: false,
});

/** The boards the workflow gives, one per step, in its order: the entries of the menu under the process, and the columns of a kanban. */
export const boardsOfWorkflow = (counts: Counts = session.counts): BoardOnScreen[] => STEPS.map((step) => boardOfStep(step, counts[step.key]));

/**
 * The board the workflow gives for every step at once, the process: the first entry of the menu, shown as the member chose, a kanban
 * or a list (decision 0110); `searched`, the list where a search goes beyond the step it was made in.
 */
export const boardOfEveryStep = (counts: Counts = session.counts, shown: 'kanban' | 'list' | 'searched' = 'kanban', filter: BoardFilter = {}): BoardOnScreen => ({
  definition: definitionOfEveryStep(shown !== 'kanban', filter),
  title: t(shown === 'searched' ? 'box.all.label' : 'nav.process'),
  icon: shown === 'searched' ? 'search' : shown,
  count: Object.values(counts).reduce((sum, n) => sum + n, 0),
  emptyText: t('box.all.empty'),
  canManage: false,
});

/** A board a member kept, as the server tells it; filtered otherwise on screen, when the member changed its filter there. */
export const boardKept = (board: Board, filter = board.filter): BoardOnScreen => ({
  definition: definitionOfBoard({ ...board, filter }),
  kept: board,
  title: board.name,
  icon: iconOfBoard(board),
  count: board.count ?? 0,
  emptyText: t('boards.empty'),
  canManage: board.canManage,
});

/** What the sub-board of a mailbox is called and shown with, as a card names its mailbox (decision 0150): by the name before its domain, and the glyph that says whose it is. */
function mailboxSign(value: string): { title: string; icon: IconName } {
  const mailbox = session.mailboxes.find(({ id }) => String(id) === value);
  if (!mailbox) return { title: value, icon: 'mail' };
  return { title: shortAmong(mailbox.email, session.mailboxes.map(({ email }) => email)), icon: mailbox.shared ? 'users' : 'mail' };
}

/** What a sub-board is called and shown with: the name of its value, or that it has none; the icon of its step, split by where a thread stands, else the colour of its value; split by mailbox, its mailbox. */
function partSign(attribute: string, value: string): { title: string; icon: IconName; tone?: Tone; absent?: boolean } {
  if (attribute === BY_MAILBOX) return mailboxSign(value);
  if (attribute === STATUS && value in WORDS) return { title: t(WORDS[value as StepKey].label), icon: stepOf(value as StepKey).icon as IconName };
  if (value === NO_VALUE) return { title: t('boards.noValue'), icon: 'tag', tone: 'grey', absent: true };
  const known = session.attributes.find(({ key }) => key === attribute);
  const named = known?.values.find(({ key }) => key === value);
  return { title: known && named ? valueLabel(known, named) : value, icon: 'tag', tone: named?.color ?? 'grey' };
}

/**
 * A sub-board of a board a member kept, as the server tells it (decision 0117): kept as its board's filter with its value, which the one on screen
 * may narrow or widen; the filter a member changes on it is not kept on its board, whose filter it is not.
 */
export function boardPart(board: Board, { value, count, changed }: BoardPart, filter?: BoardFilter): BoardOnScreen {
  const definition = definitionOfPart(board, value);
  const { title, ...sign } = partSign(board.split?.attribute ?? '', value);
  return {
    definition: filter ? { ...definition, filter } : definition,
    kept: { ...board, filter: definition.filter, mode: definition.mode, count, changed },
    title: `${board.name} › ${title}`,
    label: title,
    ...sign,
    count: count ?? 0,
    emptyText: t('boards.empty'),
    canManage: board.canManage,
  };
}

/** Whether a board on screen is a sub-board: a filter changed on it is not kept on its board. */
export const isPart = ({ definition: { origin } }: BoardOnScreen): boolean => 'board' in origin && origin.part !== undefined;

/** The address of a board on screen: as searched, as filtered when it is the process, and with one of its threads open. */
export const hrefOf = ({ definition, kept }: BoardOnScreen, search = '', threadId?: number): string => boardHref(definition.origin, search, threadId, null, filterSaidBy(definition, kept?.filter));

/** The address of a board on screen with a new email written on it: one begun, for a thread that begins in `step`, or where the board says; or the one of a number. */
export const newEmailHref = ({ definition, kept }: BoardOnScreen, step: string | number = ''): string => boardHref(definition.origin, '', undefined, null, { ...filterSaidBy(definition, kept?.filter), [NEW]: String(step) });

/** A board as the server names a view: by its number, or by its step; and what is searched in it. */
export const viewOf = ({ definition: { origin } }: BoardOnScreen, search: string): View => ('board' in origin ? { board: origin.board, search } : { box: origin.step, search });

/** The attributes whose values the cards of a board show, among the organisation's. */
export const attributesShownBy = ({ definition }: BoardOnScreen): Attribute[] => attributesOnCards(definition, session.attributes);

/** What the cards of a board are said among: the mailboxes it may show, of those the member sees, the attributes it shows, and who wrote last where every card would say it alike. */
export const amongOn = (board: BoardOnScreen, mailboxes: Mailbox[]): Among => ({
  mailboxes: mailboxesOnCards(board.definition, mailboxes),
  attributes: attributesShownBy(board),
  lastWord: lastWordOnEveryCard(board.definition, (key, value) => givenToMachinesOnly(session.lines, key, value)),
});

/** Where an email read on a board is forwarded: a new email written on that board, as New email writes one, from the mailboxes the member may use. */
const forwardsFrom = (board: BoardOnScreen, mailboxes: Mailbox[]): Forwarding | undefined =>
  mailboxes.length ? { begins: begunWith(board.definition.filter, null, mailboxes.map(({ id }) => id)), at: (id) => newEmailHref(board, id), mailboxes } : undefined;

/** A thread read from a board, as searched, by a member who writes from these mailboxes. */
export const readingFrom = (board: BoardOnScreen, search: string, threadId: number, mailboxes: Mailbox[]): ReadFrom => ({
  hrefOf: (opened, more) => boardHref(board.definition.origin, search, threadId, opened, { ...filterSaidBy(board.definition, board.kept?.filter), ...more }),
  closed: boardHref(board.definition.origin, search, undefined, null, filterSaidBy(board.definition, board.kept?.filter)),
  replies: (status) => repliesAt(board.definition, status),
  forwards: forwardsFrom(board, mailboxes),
});
