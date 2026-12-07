// A board as a member sees it: what CreateBoard, EditBoard, ListBoards and ReadEmailsOfBoard tell
// of one, and how many emails a filter keeps, which TryBoardFilter tells too.
import type { Board, BoardFilter } from '../../../shared/board.ts';
import type { Sql } from '../../tooling/db.ts';
import { conditionsOf, managesBoard } from '../computations/boards.ts';
import { SEEN_BY_MEMBER } from '../emails/email-summaries.ts';
import type { BoardRow } from '../state/boards.ts';
import type { Actor } from '../world.ts';

/** How many of the emails a member may see a filter keeps. */
export async function countOf(db: Sql, { member, organization }: Actor, filter: BoardFilter): Promise<number> {
  const { sql, params } = conditionsOf(filter, 3);
  const counted = await db.one<{ n: number }>(`SELECT count(*)::int AS n ${[SEEN_BY_MEMBER, ...sql].join(' AND ')}`, [organization.id, member.id, ...params]);
  return counted?.n ?? 0;
}

/** A board as this member sees it: whether they manage it, and how many emails it shows them now. */
export async function boardSeenBy(db: Sql, actor: Actor, row: BoardRow): Promise<Board> {
  const filter: BoardFilter = JSON.parse(row.filter_json);
  return { id: row.id, name: row.name, shared: row.shared, canManage: managesBoard(actor, row), filter, count: await countOf(db, actor, filter) };
}
