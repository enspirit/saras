// Observation: the boards a member sees, and the emails a board shows them.
import type { Board, BoardFilter, EmailsOfBoard, FilterTried } from '../../../shared/board.ts';
import type { Db } from '../../tooling/db.ts';
import { conditionsOf, filterKept, managesBoard } from '../computations/boards.ts';
import type { Conditions } from '../computations/boards.ts';
import { readFrom } from '../state/views.ts';
import { boardFor, boardsSeenBy } from '../state/boards.ts';
import type { BoardRow } from '../state/boards.ts';
import type { Actor } from '../world.ts';
import { SEEN_BY_MEMBER, emailSummaries, emailsOfView } from './emails.ts';

/** How many of the emails a member may see these conditions keep. */
async function countOf(db: Db, actor: Actor, conditions: Conditions): Promise<number> {
  const counted = await db.one<{ n: number }>(`SELECT count(*)::int AS n ${[SEEN_BY_MEMBER, ...conditions.sql].join(' AND ')}`, [...readFrom(actor, conditions), ...conditions.params]);
  return counted?.n ?? 0;
}

/** A board as this member sees it: whether they manage it, and how many emails it shows them now. */
export async function boardSeenBy(db: Db, actor: Actor, row: BoardRow): Promise<Board> {
  const filter: BoardFilter = JSON.parse(row.filter_json);
  const across = row.org_id === null;
  return { id: row.id, name: row.name, shared: row.shared, across, canManage: managesBoard(actor, row), filter, count: await countOf(db, actor, { ...conditionsOf(filter, 3), across }) };
}

/** The shared boards, then the member's own. */
export async function boardsFor(db: Db, actor: Actor): Promise<Board[]> {
  const boards: Board[] = [];
  for (const row of await boardsSeenBy(db, actor)) boards.push(await boardSeenBy(db, actor, row));
  return boards;
}

/** A board, with the 200 most recent emails it shows this member, as searched: only those of mailboxes they may use. */
export async function emailsOfBoard(db: Db, actor: Actor, boardId: number, search = ''): Promise<EmailsOfBoard> {
  const board = await boardSeenBy(db, actor, await boardFor(db, actor, boardId));
  return { board, emails: await emailsOfView(db, actor, { board: board.id, search }) };
}

/** How many of the most recent matches are told when a filter is tried. */
const SHOWN_WHEN_TRIED = 5;

/** What a filter would show this member, before any board keeps it: how many emails, and the most recent ones; across organisations when it is for such a board. Nothing is kept. */
export async function tryFilter(db: Db, actor: Actor, given: BoardFilter, across = false): Promise<FilterTried> {
  const conditions = { ...conditionsOf(filterKept(given), 3), across };
  const emails = await emailSummaries(db, actor, conditions);
  return { count: await countOf(db, actor, conditions), emails: emails.slice(0, SHOWN_WHEN_TRIED) };
}
