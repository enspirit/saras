// A board as a member sees it: what CreateBoard, EditBoard, ListBoards and ReadEmailsOfBoard tell
// of one.
import type { Board, BoardFilter } from '../../../shared/board.ts';
import type { Sql } from '../../tooling/db.ts';
import { conditionsOf, managesBoard } from '../computations/boards.ts';
import type { BoardRow } from './state/boards.ts';
import { countMeeting } from '../emails/state/email-summaries.ts';
import type { Actor } from '../world.ts';

export const filterOf = (row: BoardRow): BoardFilter => JSON.parse(row.filter_json);

/** A board as this member sees it: whether they manage it, and the `count` emails it shows them now. */
export const boardShowing = (actor: Actor, row: BoardRow, count: number): Board => ({ id: row.id, name: row.name, shared: row.shared, canManage: managesBoard(actor, row), filter: filterOf(row), count });

/** One board as this member sees it, its emails counted. */
export const boardSeenBy = async (db: Sql, actor: Actor, row: BoardRow): Promise<Board> => boardShowing(actor, row, await countMeeting(db, actor, conditionsOf(filterOf(row), 3)));
