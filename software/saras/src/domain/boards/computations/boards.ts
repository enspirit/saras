// Pure: boards — the attributes a filter keeps, the conditions it puts on emails, who manages a board.
import { STATUS } from '../../../../shared/attribute.ts';
import type { BoardFilter, BoardGiven, ReversibleConditions } from '../../../../shared/board.ts';
import type { StepKey } from '../../../../shared/workflow.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import type { Actor } from '../../world.ts';
import { isAttributeKey } from '../../attributes/computations/attributes.ts';
import { both, containing } from '../../emails/computations/conditions.ts';
import { RECEIVED } from '../../emails/computations/sides.ts';
import { lastWordCondition } from '../../emails/computations/search.ts';
import type { Conditions } from '../../emails/computations/conditions.ts';

/** The conditions on attributes a filter keeps: those of attributes we know how to name. */
function reduced<C extends ReversibleConditions>(conditions: C): C {
  const { attributes, ...others } = conditions;
  const known = Object.entries(attributes ?? {}).filter(([key]) => isAttributeKey(key));
  return (known.length ? { ...others, attributes: Object.fromEntries(known) } : others) as C;
}

/** ReqPost of CreateBoard and EditBoard: the filter is kept reduced to the attributes we know. */
export const filterKept = (filter: BoardFilter): BoardFilter => (filter.except ? { ...reduced(filter), except: reduced(filter.except) } : reduced(filter));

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

/** The condition one attribute puts on the thread of an email: the step it stands in, or the value it has for another. */
function onAttribute(key: string, values: string[]): Part {
  if (key === STATUS) return part('t.status = ANY(?)', values);
  return part("(t.attributes_json::jsonb -> '" + Number(key) + "' ->> 'value') = ANY(?)", values);
}

/** The conditions on what an email is: its attributes, where it arrived, how recent. */
const whatItIs = (filter: BoardFilter): Part[] => [
  ...Object.entries(filter.attributes ?? {}).map(([key, values]) => onAttribute(key, values)),
  ...(filter.mailbox ? [part('e.account_id = ANY(?)', filter.mailbox)] : []),
  ...(filter.received ? [part('e.date > now() - make_interval(days => ?)', filter.received)] : []),
];

/** The conditions on what an email says: who wrote it, and the words it holds, each of them a condition. */
const whatItSays = (filter: BoardFilter): Part[] => [
  ...(filter.from ? [part('(e.from_name ILIKE ? OR e.from_addr ILIKE ?)', containing(filter.from))] : []),
  ...(filter.keywords ?? '').split(/\s+/).filter(Boolean).map((word) => part('(e.subject ILIKE ? OR e.body_text ILIKE ?)', containing(word))),
];

/** The conditions that take no parameter: whether an email came with attachments, and who wrote last in its thread. */
function factsOf({ attachment, lastWord }: BoardFilter): string[] {
  const facts: string[] = [];
  if (attachment !== undefined) facts.push(attachment ? "e.attachments_json <> '[]'" : "e.attachments_json = '[]'");
  if (lastWord) facts.push(lastWordCondition(lastWord));
  return facts;
}

const partsOf = (filter: BoardFilter): Part[] => [...whatItIs(filter), ...whatItSays(filter)];

/** A condition said the other way round. What is unknown is not true: an email without a value for an attribute is none of its values. */
const reversed = ([write, param]: Part): Part => [(n) => `(${write(n)}) IS NOT TRUE`, param];

/**
 * The conditions a filter puts on emails, their parameters numbered from `first`: those an email must meet, then those it must not.
 * A board shows what was received: what the mailbox sent is read in its thread.
 */
export function conditionsOf(filter: BoardFilter, first: number): Conditions {
  const parts = [...partsOf(filter), ...partsOf(filter.except ?? {}).map(reversed)];
  const sql = [RECEIVED, ...parts.map(([write], index) => write(first + index))];
  return { sql: [...sql, ...factsOf(filter)], params: parts.map(([, param]) => param) };
}

/** The conditions of a filter, of the threads that stand in one step: the process shows them a step at a time. */
export function conditionsInStep(filter: BoardFilter, step: StepKey, first: number): Conditions {
  const own = conditionsOf(filter, first);
  return both(own, { sql: [`t.status = $${first + own.params.length}`], params: [step] });
}

/** The conditions of several filters, to be met in one statement: the parameters of each are numbered after those of the one before, from `first`. */
export function conditionsOfEach(filters: BoardFilter[], first: number): Conditions[] {
  let next = first;
  return filters.map((filter) => {
    const conditions = conditionsOf(filter, next);
    next += conditions.params.length;
    return conditions;
  });
}
