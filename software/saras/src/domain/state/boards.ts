// State: the boards of an organisation's members, and those of a person that are of no organisation.
import type { BoardGiven } from '../../../shared/board.ts';
import type { Db } from '../../tooling/db.ts';
import { Refusal } from '../refusal.ts';
import type { Actor } from '../world.ts';

/** A board as it is kept: whose it is, and its filter as JSON. */
export interface BoardRow {
  id: number;
  /** None for a board across organisations. */
  org_id: number | null;
  user_id: number;
  shared: boolean;
  name: string;
  filter_json: string;
}

/** Derived notion "sees a board": it is in the organisation the member acts in, or of none, and is theirs or shared. One of no organisation is never shared. */
const SEEN = '(org_id = $1 OR org_id IS NULL) AND (user_id = $2 OR shared)';

/** Where a board stands in the order its member gave: null for one they never placed. */
const PLACE = `array_position(ARRAY(SELECT jsonb_array_elements_text(u.board_order_json::jsonb)::int FROM users u WHERE u.id = $2), id)`;

/** The boards a member sees, in the order they gave them; those they never placed after, the shared ones first, then their own, each in the order they were made. */
export const boardsSeenBy = (db: Db, { member, organization }: Actor): Promise<BoardRow[]> =>
  db.query<BoardRow>(`SELECT * FROM boards WHERE ${SEEN} ORDER BY ${PLACE} NULLS LAST, shared DESC, id`, [organization.id, member.id]);

/** The order a member gives to their boards: theirs alone. */
export const keepBoardOrder = async (db: Db, memberId: number, boardIds: number[]): Promise<void> =>
  void (await db.run('UPDATE users SET board_order_json = $1 WHERE id = $2', [JSON.stringify(boardIds), memberId]));

/** The board with this number, if the member sees it. Refused as not found otherwise: what one may not see does not exist. */
export async function boardFor(db: Db, { member, organization }: Actor, id: number): Promise<BoardRow> {
  const board = await db.one<BoardRow>(`SELECT * FROM boards WHERE ${SEEN} AND id = $3`, [organization.id, member.id, id]);
  if (!board) throw new Refusal('notFound', 'boards.notFound');
  return board;
}

/** The organisation a board is of: the one acted in, or none when it is across organisations. */
const organisationOf = ({ organization }: Actor, { across }: BoardGiven): number | null => (across ? null : organization.id);

export async function addBoard(db: Db, actor: Actor, given: BoardGiven): Promise<BoardRow> {
  const { name, shared, filter } = given;
  const added = await db.one<BoardRow>('INSERT INTO boards (org_id, user_id, shared, name, filter_json) VALUES ($1, $2, $3, $4, $5) RETURNING *', [
    organisationOf(actor, given),
    actor.member.id,
    shared,
    name,
    JSON.stringify(filter),
  ]);
  return added!;
}

/** A board as it is from now on: one that is not across organisations is of the organisation acted in. */
export const changeBoard = async (db: Db, actor: Actor, id: number, given: BoardGiven): Promise<BoardRow> =>
  (await db.one<BoardRow>('UPDATE boards SET name = $1, shared = $2, filter_json = $3, org_id = $4 WHERE id = $5 RETURNING *', [
    given.name, given.shared, JSON.stringify(given.filter), organisationOf(actor, given), id,
  ]))!;

export const forgetBoard = async (db: Db, id: number): Promise<void> => void (await db.run('DELETE FROM boards WHERE id = $1', [id]));
