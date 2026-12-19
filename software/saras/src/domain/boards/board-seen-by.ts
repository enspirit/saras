// A board as a member sees it: what CreateBoard, EditBoard and ListBoards tell of one, its threads and those of its sub-boards
// counted as the menu counts them, in one statement over the threads (decisions 0116, 0117).
import type { Attribute } from '../../../shared/attribute.ts';
import type { Board, BoardFilter, BoardPart, BoardSplit } from '../../../shared/board.ts';
import type { Sql } from '../../tooling/db.ts';
import { managesBoard } from './computations/boards.ts';
import { menuCountsOf } from './computations/counted.ts';
import type { Counted } from './computations/counted.ts';
import { partFilter, partValues } from './computations/split.ts';
import type { BoardRow } from './state/boards.ts';
import { attributesOf } from '../attributes/state/attributes.ts';
import { countThreads } from '../emails/state/threads.ts';
import type { Actor } from '../world.ts';

export const filterOf = (row: BoardRow): BoardFilter => JSON.parse(row.filter_json);

export const splitOf = (row: BoardRow): BoardSplit | undefined => (row.split_json ? JSON.parse(row.split_json) : undefined);

/** Where a board and each of its sub-boards find their counts. */
interface Place {
  row: BoardRow;
  own: Counted;
  parts: { value: string; counted: Counted }[];
}

/** What a count of the menu says, at its place: a number, or nothing for what is not counted. */
type At = (index?: number) => number | undefined;

const told = (count?: number, changed?: number): { count?: number; changed?: number } =>
  ({ ...(count === undefined ? {} : { count }), ...(changed === undefined ? {} : { changed }) });

/** A board as this member sees it: whether they manage it, how many threads it shows them and how many changed, how it splits, and its sub-boards counted. */
function boardShowing(actor: Actor, { row, own, parts }: Place, at: At): Board {
  const split = splitOf(row);
  const shown: BoardPart[] = parts.map(({ value, counted }) => ({ value, ...told(at(counted.count), at(counted.changed)) }));
  return {
    id: row.id, name: row.name, shared: row.shared, canManage: managesBoard(actor, row), mode: row.mode, filter: filterOf(row),
    ...told(at(own.count), at(own.changed)), ...(split ? { split, parts: shown } : {}),
  };
}

/** The filters counted for one board: its own, then one per sub-board. */
const filtersOf = (row: BoardRow, attributes: Attribute[]): { values: string[]; filters: BoardFilter[] } => {
  const [filter, split] = [filterOf(row), splitOf(row)];
  const values = split ? partValues(split, filter, attributes) : [];
  return { values, filters: [filter, ...values.map((value) => partFilter(filter, split!, value))] };
};

/** The boards as this member sees them, each with its sub-boards, all counted in one statement; what changed since each moment given. */
export async function boardsShowing(db: Sql, actor: Actor, rows: BoardRow[], moments: (Date | undefined)[] = []): Promise<Board[]> {
  const attributes = rows.some((row) => row.split_json) ? await attributesOf(db, actor.organization) : [];
  const each = rows.map((row) => filtersOf(row, attributes));
  const flat = each.flatMap(({ filters }, index) => filters.map((filter) => ({ filter, moment: moments[index] })));
  const { asked, each: counted } = menuCountsOf(flat.map(({ filter }) => filter), flat.map(({ moment }) => moment), 3);
  const numbers = await countThreads(db, actor, asked);
  const at: At = (index) => (index === undefined ? undefined : numbers[index]);
  let next = 0;
  const places: Place[] = rows.map((row, index) => {
    const own = counted[next++]!;
    return { row, own, parts: each[index]!.values.map((value) => ({ value, counted: counted[next++]! })) };
  });
  return places.map((place) => boardShowing(actor, place, at));
}

/** One board as this member sees it, counted as the menu counts it. */
export const boardSeenBy = async (db: Sql, actor: Actor, row: BoardRow): Promise<Board> => (await boardsShowing(db, actor, [row]))[0]!;
