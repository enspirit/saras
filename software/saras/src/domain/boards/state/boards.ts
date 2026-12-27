// State: the boards of an organisation's members.
import type { BoardGiven, BoardMode } from '../../../../shared/board.ts';
import type { Sql } from '../../../tooling/db.ts';
import { Refusal } from '../../refusal.ts';
import type { Actor } from '../../world.ts';

/** A board as it is kept: whose it is, how it is shown, and its filter as JSON. */
export interface BoardRow {
  id: number;
  org_id: number;
  user_id: number;
  shared: boolean;
  name: string;
  mode: BoardMode;
  filter_json: string;
  /** How it splits into sub-boards, as JSON; null when it does not. */
  split_json: string | null;
}

/** Derived notion "sees a board": it is in the member's organisation, and is theirs or shared. */
const SEEN = 'org_id = $1 AND (user_id = $2 OR shared)';

/** Where a board stands in the order its member gave: null for one they never placed. */
const PLACE = `array_position(ARRAY(SELECT jsonb_array_elements_text(u.board_order_json::jsonb)::int FROM users u WHERE u.id = $2), id)`;

/** The boards a member sees, the one of the key they ask with alone when they ask with one, in the order they gave them; those they never placed after, the shared ones first, then their own, each in the order they were made. */
export const boardsSeenBy = (db: Sql, { member, organization, key }: Actor): Promise<BoardRow[]> =>
  db.query<BoardRow>(`SELECT * FROM boards WHERE ${SEEN} AND ($3::int IS NULL OR id = $3) ORDER BY ${PLACE} NULLS LAST, shared DESC, id`, [organization.id, member.id, key?.board ?? null]);

/** The order a member gives to their boards: theirs alone. */
export const keepBoardOrder = async (db: Sql, memberId: number, boardIds: number[]): Promise<void> =>
  void (await db.run('UPDATE users SET board_order_json = $1 WHERE id = $2', [JSON.stringify(boardIds), memberId]));

/** The board with this number, if the member sees it. Refused as not found otherwise: what one may not see does not exist. */
export async function boardFor(db: Sql, { member, organization }: Actor, id: number): Promise<BoardRow> {
  const board = await db.one<BoardRow>(`SELECT * FROM boards WHERE ${SEEN} AND id = $3`, [organization.id, member.id, id]);
  if (!board) throw new Refusal('notFound', 'boards.notFound');
  return board;
}

const splitJson = (split: BoardGiven['split']): string | null => (split ? JSON.stringify(split) : null);

export async function addBoard(db: Sql, { member, organization }: Actor, { name, shared, mode, filter, split }: BoardGiven): Promise<BoardRow> {
  const added = await db.one<BoardRow>('INSERT INTO boards (org_id, user_id, shared, name, mode, filter_json, split_json) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *', [
    organization.id,
    member.id,
    shared,
    name,
    mode,
    JSON.stringify(filter),
    splitJson(split),
  ]);
  return added!;
}

export const changeBoard = async (db: Sql, id: number, { name, shared, mode, filter, split }: BoardGiven): Promise<BoardRow> =>
  (await db.one<BoardRow>('UPDATE boards SET name = $1, shared = $2, mode = $3, filter_json = $4, split_json = $5 WHERE id = $6 RETURNING *', [name, shared, mode, JSON.stringify(filter), splitJson(split), id]))!;

export const forgetBoard = async (db: Sql, id: number): Promise<void> => void (await db.run('DELETE FROM boards WHERE id = $1', [id]));

/** Forgets every board of an organisation, shared or a member's own. */
export const forgetBoards = async (db: Sql, organizationId: number): Promise<void> => void (await db.run('DELETE FROM boards WHERE org_id = $1', [organizationId]));
