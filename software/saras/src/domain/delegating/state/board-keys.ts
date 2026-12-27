// State: the keys members gave AI agents, each to one board. What opens is told once and only its hash is kept.
import type { BoardFilter } from '../../../../shared/board.ts';
import type { BoardKey, BoardKeyGiven, BoardKeyState } from '../../../../shared/board-key.ts';
import { tokenHash } from '../../../tooling/crypto.ts';
import type { Sql } from '../../../tooling/db.ts';
import { memberOf, organizationById } from '../../access/state/members.ts';
import type { BoardRow } from '../../boards/state/boards.ts';
import { Refusal } from '../../refusal.ts';
import type { Actor } from '../../world.ts';

/** What the key an AI agent came with opens. */
export interface KeyOpened {
  id: number;
  /** The agent, as its member calls it. */
  name: string;
  board: string;
  filter: BoardFilter;
  settable: string[];
  expiresAt: Date;
}

/** Who an AI agent is to an operation: the member who gave it its key, through whom it sees no more than they do, and what that key opens. */
export interface Delegate {
  actor: Actor;
  key: KeyOpened;
}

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

/** The key this secret is that of, whatever it still opens. */
interface FoundRow {
  id: number;
  org_id: number;
  user_id: number;
  name: string;
  board: string;
  filter_json: string;
  settable_json: string;
  expires_at: Date;
  state: BoardKeyState;
}

/** How long a key is taken as still in use: that it was used is written again once this has passed, and not at every request. */
const USED_EVERY_MINUTES = 5;

const noteUsed = (db: Sql, id: number): Promise<number> =>
  db.run('UPDATE board_keys SET used_at = now() WHERE id = $1 AND (used_at IS NULL OR used_at < now() - make_interval(mins => $2))', [id, USED_EVERY_MINUTES]);

/** Who comes with this secret, and what of the state says whether they are let in: where the key stands. Nobody, when no key has it. */
export async function keyWith(db: Sql, secret: string): Promise<{ delegate: Delegate; state: BoardKeyState } | undefined> {
  const found = await db.one<FoundRow>(`SELECT k.*, b.name AS board, ${STATE} AS state FROM board_keys k JOIN boards b ON b.id = k.board_id WHERE k.token_hash = $1`, [tokenHash(secret)]);
  if (!found) return undefined;
  const { role, ...member } = await memberOf(db, found.org_id, found.user_id);
  const actor: Actor = { member, membership: { user_id: member.id, org_id: found.org_id, role, created_at: member.created_at }, organization: await organizationById(db, found.org_id) };
  await noteUsed(db, found.id);
  const { id, name, board, expires_at: expiresAt } = found;
  return { state: found.state, delegate: { actor, key: { id, name, board, filter: JSON.parse(found.filter_json), settable: JSON.parse(found.settable_json), expiresAt } } };
}
