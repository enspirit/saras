// Pure: how a board splits into sub-boards (decision 0117): one per value of an attribute, which keeps the threads of the board
// that have that value. The filter of a sub-board is its board's, with that value for the attribute; the values are those of
// the attribute its board keeps, in the order of the attribute.
import { STATUS } from '../../../../shared/attribute.ts';
import type { Attribute } from '../../../../shared/attribute.ts';
import type { BoardFilter, BoardSplit } from '../../../../shared/board.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';

/** ReqPre of a split: by an attribute of the organisation; by where a thread stands, its sub-boards are lists, since a kanban of one step would be one column. */
export function maySplit(split: BoardSplit | undefined, attributes: Pick<Attribute, 'key'>[]): Verdict<true> {
  if (!split) return accept(true);
  if (!attributes.some(({ key }) => key === split.attribute)) return refuse('invalid', 'boards.splitUnknown');
  return split.attribute === STATUS && split.mode === 'kanban' ? refuse('invalid', 'boards.splitKanbanByStep') : accept(true);
}

/** The values a board split so has a sub-board for: those of the attribute that its filter keeps, in the order of the attribute; none of an attribute it does not know. */
export function partValues({ attribute }: BoardSplit, filter: BoardFilter, attributes: Pick<Attribute, 'key' | 'values'>[]): string[] {
  const kept = filter.attributes?.[attribute] as string[] | undefined;
  const values = attributes.find(({ key }) => key === attribute)?.values.map(({ key }) => key) ?? [];
  return kept ? values.filter((value) => kept.includes(value)) : values;
}

/** The filter of a sub-board: its board's, with its value for the attribute the board splits by. */
export const partFilter = (filter: BoardFilter, { attribute }: BoardSplit, value: string): BoardFilter =>
  ({ ...filter, attributes: { ...filter.attributes, [attribute]: [value] } });
