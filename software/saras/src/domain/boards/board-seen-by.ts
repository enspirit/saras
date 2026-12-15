// A board as a member sees it: what CreateBoard, EditBoard and ListBoards tell
// of one.
import type { Board, BoardFilter } from '../../../shared/board.ts';
import type { Sql } from '../../tooling/db.ts';
import { conditionsOf, managesBoard } from './computations/boards.ts';
import type { BoardRow } from './state/boards.ts';
import { countThreadsMeeting } from '../emails/state/threads.ts';
import type { Actor } from '../world.ts';

export const filterOf = (row: BoardRow): BoardFilter => JSON.parse(row.filter_json);

/** A board as this member sees it: whether they manage it, the `count` threads it shows them now, and how many of them `changed` since a moment, when one was asked. */
export const boardShowing = (actor: Actor, row: BoardRow, count: number, changed?: number): Board =>
  ({ id: row.id, name: row.name, shared: row.shared, canManage: managesBoard(actor, row), mode: row.mode, filter: filterOf(row), count, ...(changed === undefined ? {} : { changed }) });

/** One board as this member sees it, its threads counted. */
export const boardSeenBy = async (db: Sql, actor: Actor, row: BoardRow): Promise<Board> => boardShowing(actor, row, (await countThreadsMeeting(db, actor, [conditionsOf(filterOf(row), 3)]))[0] ?? 0);
