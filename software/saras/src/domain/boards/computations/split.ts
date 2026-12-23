// Pure: how a board splits into sub-boards (decision 0117): one per value of an attribute, which keeps the threads of the board
// that have that value; or one per mailbox, which keeps those of the board in that mailbox (decision 0151). The filter of a
// sub-board is its board's with its value (`partFilter`, shared/board.ts); the values are those of the attribute its board keeps,
// in the order of the attribute, or the mailboxes it keeps among those the member may use, in the order they are listed.
import { STATUS } from '../../../../shared/attribute.ts';
import type { Attribute } from '../../../../shared/attribute.ts';
import { BY_MAILBOX } from '../../../../shared/board.ts';
import type { BoardFilter, BoardSplit } from '../../../../shared/board.ts';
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

/** The values a board split so has a sub-board for: those its filter keeps, in their order; none of an attribute it does not know. */
export function partValues({ attribute }: BoardSplit, filter: BoardFilter, { attributes, mailboxes }: SplitAmong): string[] {
  if (attribute === BY_MAILBOX) return mailboxes.filter((id) => !filter.mailbox || filter.mailbox.includes(id)).map(String);
  const kept = filter.attributes?.[attribute] as string[] | undefined;
  const values = attributes.find(({ key }) => key === attribute)?.values.map(({ key }) => key) ?? [];
  return kept ? values.filter((value) => kept.includes(value)) : values;
}
