// Pure: how a board splits into sub-boards (decision 0117): one per value of an attribute, which keeps the threads of the board
// that have that value; or one per mailbox, which keeps those of the board in that mailbox (decision 0151). The filter of a
// sub-board is its board's with its value (`partFilter`, shared/board.ts); the values are those of the attribute its board keeps,
// in the order of the attribute, or the mailboxes it keeps among those the member may use, in the order they are listed. Before
// the values of an attribute comes a sub-board of the threads that have no value of it (decision 0145), which where a thread
// stands never lacks, nor a mailbox; it is told only while it keeps a thread (`partsTold`).
import { STATUS } from '../../../../shared/attribute.ts';
import type { Attribute } from '../../../../shared/attribute.ts';
import { BY_MAILBOX, NO_VALUE } from '../../../../shared/board.ts';
import type { BoardFilter, BoardPart, BoardSplit } from '../../../../shared/board.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';

/** ReqPre of a split: by mailbox, or by an attribute of the organisation; by where a thread stands, its sub-boards are lists, since a kanban of one step would be one column. */
export function maySplit(split: BoardSplit | undefined, attributes: Pick<Attribute, 'key'>[]): Verdict<true> {
  if (!split || split.attribute === BY_MAILBOX) return accept(true);
  if (!attributes.some(({ key }) => key === split.attribute)) return refuse('invalid', 'boards.splitUnknown');
  return split.attribute === STATUS && split.mode === 'kanban' ? refuse('invalid', 'boards.splitKanbanByStep') : accept(true);
}

/** What a board's values are chosen among: the attributes of the organisation, and the mailboxes the member may use, by their numbers, in order. */
export interface SplitAmong {
  attributes: Pick<Attribute, 'key' | 'values'>[];
  mailboxes: number[];
}

/** The values a board split so has a sub-board for: no value first, then those of the attribute, in its order; of them all, those its filter keeps; none of an attribute it does not know. */
export function partValues({ attribute }: BoardSplit, filter: BoardFilter, { attributes, mailboxes }: SplitAmong): string[] {
  if (attribute === BY_MAILBOX) return mailboxes.filter((id) => !filter.mailbox || filter.mailbox.includes(id)).map(String);
  const kept = filter.attributes?.[attribute] as string[] | undefined;
  const known = attributes.find(({ key }) => key === attribute);
  const values = known ? [...(attribute === STATUS ? [] : [NO_VALUE]), ...known.values.map(({ key }) => key)] : [];
  return kept ? values.filter((value) => kept.includes(value)) : values;
}

/** The sub-boards a member is told: each, but the one of no value when it is counted and keeps no thread. */
export const partsTold = (parts: BoardPart[]): BoardPart[] => parts.filter(({ value, count }) => value !== NO_VALUE || count !== 0);
