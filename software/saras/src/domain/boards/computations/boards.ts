// Pure: boards — the attributes a filter keeps, the conditions it puts on emails, who manages a board.
import { STATUS } from '../../../../shared/attribute.ts';
import { NO_VALUE } from '../../../../shared/board.ts';
import type { BoardFilter, BoardGiven } from '../../../../shared/board.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import type { Actor } from '../../world.ts';
import { isAttributeKey } from '../../attributes/computations/attributes.ts';
import { RECEIVED } from '../../emails/computations/sides.ts';
import { readConditions, turnConditions } from '../../emails/computations/search.ts';
import type { Conditions } from '../../emails/computations/conditions.ts';

/** ReqPost of CreateBoard and EditBoard: the filter is kept reduced to the attributes we know. */
export function filterKept(filter: BoardFilter): BoardFilter {
  const { attributes, ...others } = filter;
  const known = Object.entries(attributes ?? {}).filter(([key]) => isAttributeKey(key));
  return (known.length ? { ...others, attributes: Object.fromEntries(known) } : others) as BoardFilter;
}

/** A board as it is kept: as given, its filter reduced. */
export const boardKept = (given: BoardGiven): BoardGiven => ({ ...given, filter: filterKept(given.filter) });

type Owned = { shared: boolean; user_id: number };

/** ReqPre of sharing a board: only administrators decide what every member sees. */
export const mayShare = ({ membership }: Actor, shared: boolean): Verdict<true> => (!shared || membership.role === 'admin' ? accept(true) : refuse('forbidden', 'boards.sharedByAdministrators'));

/** Derived notion "manages a board": its owner; for a shared one, the administrators. */
export const managesBoard = ({ member, membership }: Actor, board: Owned): boolean => (board.shared ? membership.role === 'admin' : board.user_id === member.id);

export const mayManageBoard = (actor: Actor, board: Owned): Verdict<true> => (managesBoard(actor, board) ? accept(true) : refuse('forbidden', 'boards.notYours'));

/**
 * The order of ArrangeBoards: the boards given that the member sees, then the ones they did not
 * name, in the order they had. Whatever is given, every board seen has a place.
 */
export function boardsArranged(seen: number[], given: number[]): number[] {
  const named = given.filter((id) => seen.includes(id));
  return [...new Set([...named, ...seen])];
}

/** One condition: its SQL, given the number of its parameter, and that parameter. */
type Part = [write: (n: number) => string, param: unknown];
const part = (sql: string, param: unknown): Part => [(n) => sql.replaceAll('?', '$' + n), param];

/** The condition one attribute puts on the thread of an email: the step it stands in, or the value it has for another, which may be none. */
function onAttribute(key: string, values: string[]): Part {
  if (key === STATUS) return part('t.status = ANY(?)', values);
  const value = "(t.attributes_json::jsonb -> '" + Number(key) + "' ->> 'value')";
  return part(`(${value} = ANY(?) OR (${value} IS NULL AND '${NO_VALUE}' = ANY(?)))`, values);
}

/** The conditions on what a thread is: its values for the attributes, where it stands among them, and its mailbox. */
const partsOf = (filter: BoardFilter): Part[] => [
  ...Object.entries(filter.attributes ?? {}).map(([key, values]) => onAttribute(key, values)),
  ...(filter.mailbox ? [part('t.account_id = ANY(?)', filter.mailbox)] : []),
];

/** The conditions on what a thread is, alone, their parameters numbered from `first`: what the menu counts with the threads and no email (decision 0116). */
export function threadConditionsOf(filter: BoardFilter, first: number): Conditions {
  const parts = partsOf(filter);
  return { sql: parts.map(([write], index) => write(first + index)), params: parts.map(([, param]) => param) };
}

/**
 * The conditions a filter puts on emails, their parameters numbered from `first`: what their thread is, whose turn it is in
 * it, and whether it is read. A filter kept before decision 0115 may say more, which is not read. A board shows what was received: what the mailbox sent
 * is read in its thread.
 */
export function conditionsOf(filter: BoardFilter, first: number): Conditions {
  const parts = partsOf(filter);
  const sql = [RECEIVED, ...parts.map(([write], index) => write(first + index))];
  return { sql: [...sql, ...turnConditions({ lastWord: filter.lastWord, drafting: filter.drafting }), ...readConditions(filter.unread)], params: parts.map(([, param]) => param) };
}
