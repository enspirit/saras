// State: the keys members gave AI agents, each to one board. What opens is told once and only its hash is kept.
import type { BoardKey, BoardKeyGiven } from '../../../../shared/board-key.ts';
import { tokenHash } from '../../../tooling/crypto.ts';
import type { Sql } from '../../../tooling/db.ts';
import type { BoardRow } from '../../boards/state/boards.ts';
import { Refusal } from '../../refusal.ts';
import type { Actor } from '../../world.ts';

/**
 * Where a key `k` to the board `b` stands. Paused: the board keeps other conversations than when its member last confirmed the key, or is one
 * they no longer see.
 */
const STATE = `CASE WHEN k.expires_at <= now() THEN 'expired'
  WHEN b.filter_json::jsonb <> k.filter_json::jsonb OR b.org_id <> k.org_id OR NOT (b.shared OR b.user_id = k.user_id) THEN 'paused' ELSE 'open' END`;

const TOLD = `SELECT k.id, k.name, k.board_id AS board, k.settable_json AS "settableJson", ${STATE} AS state, k.created_at AS "createdAt", k.expires_at AS "expiresAt", k.used_at AS "usedAt"
  FROM board_keys k JOIN boards b ON b.id = k.board_id`;

type ToldRow = Omit<BoardKey, 'attributes' | 'createdAt' | 'expiresAt' | 'usedAt'> & { settableJson: string; createdAt: Date; expiresAt: Date; usedAt: Date | null };

const told = ({ settableJson, createdAt, expiresAt, usedAt, ...key }: ToldRow): BoardKey =>
  ({ ...key, attributes: JSON.parse(settableJson), createdAt: createdAt.toISOString(), expiresAt: expiresAt.toISOString(), usedAt: usedAt?.toISOString() ?? null });

/** The keys a member made in the organisation they act in, the most recent first. */
export const keysOf = async (db: Sql, { member, organization }: Actor): Promise<BoardKey[]> =>
  (await db.query<ToldRow>(`${TOLD} WHERE k.org_id = $1 AND k.user_id = $2 ORDER BY k.id DESC`, [organization.id, member.id])).map(told);

/** The key of this number, when the member made it; refused as not found otherwise. */
export async function keyFor(db: Sql, { member, organization }: Actor, id: number): Promise<BoardKey> {
  const row = await db.one<ToldRow>(`${TOLD} WHERE k.org_id = $1 AND k.user_id = $2 AND k.id = $3`, [organization.id, member.id, id]);
  if (!row) throw new Refusal('notFound', 'boardKeys.notFound');
  return told(row);
}

/** Keeps a key to a board as it filters now; returns its number. */
export async function addKey(db: Sql, { member, organization }: Actor, board: BoardRow, { name, days, attributes }: BoardKeyGiven, secret: string): Promise<number> {
  const added = await db.one<{ id: number }>(
    `INSERT INTO board_keys (org_id, user_id, board_id, name, token_hash, filter_json, settable_json, expires_at) VALUES ($1, $2, $3, $4, $5, $6, $7, now() + make_interval(days => $8)) RETURNING id`,
    [organization.id, member.id, board.id, name, tokenHash(secret), board.filter_json, JSON.stringify(attributes), days],
  );
  return added!.id;
}

/** Has a key open its board as it filters now. */
export const confirmKey = async (db: Sql, id: number, board: BoardRow): Promise<void> => void (await db.run('UPDATE board_keys SET filter_json = $1 WHERE id = $2', [board.filter_json, id]));

export const forgetKey = async (db: Sql, id: number): Promise<void> => void (await db.run('DELETE FROM board_keys WHERE id = $1', [id]));
