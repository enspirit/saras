// A board as a member sees it: what CreateBoard, EditBoard, ListBoards and ReadEmailsOfBoard tell
// of one.
import type { Board, BoardFilter } from '../../../shared/board.ts';
import type { Sql } from '../../tooling/db.ts';
import { conditionsOf, managesBoard } from '../computations/boards.ts';
import type { BoardRow } from '../state/boards.ts';
import { countMeeting } from '../state/email-summaries.ts';
import type { Actor } from '../world.ts';

/** A board as this member sees it: whether they manage it, and how many emails it shows them now. */
export async function boardSeenBy(db: Sql, actor: Actor, row: BoardRow): Promise<Board> {
  const filter: BoardFilter = JSON.parse(row.filter_json);
  return { id: row.id, name: row.name, shared: row.shared, canManage: managesBoard(actor, row), filter, count: await countMeeting(db, actor, conditionsOf(filter, 3)) };
}
