// The member's own filters (filter-scope.ts), as the browser keeps them: from one board to the next, sub-boards included, and from
// one visit to the next, as the language and since when are; of one organisation, and forgotten when the member signs out. What is kept
// is what the menu of the filters says, the keys of values and the numbers of mailboxes: nothing of a mail (decision 0118).

import { definitionOfPart, definitionOfStep } from '../../shared/board-definition.ts';
import type { BoardOrigin } from '../../shared/board-definition.ts';
import { BY_MAILBOX } from '../../shared/board.ts';
import type { Board, BoardFilter } from '../../shared/board.ts';
import { STATUS } from '../../shared/attribute.ts';
import { keyNow, stepOf } from '../../shared/workflow.ts';
import { refreshBoards, session } from '../session.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { attributeThing, hasScope, rescoped, scoped } from './filter-scope.ts';
import type { Scope } from './filter-scope.ts';
import { filterAt, sameFilter, withoutStep } from './process-filter.ts';

const STORAGE_KEY = 'saras.filters';

/** Of which organisation the filters kept are: those of another are not the member's here. */
const where = (): string => String(session.me?.organization.id ?? '');

/** The member's filters, the steps named as today: those kept before decision 0131 say the old keys. */
function withKeysNow(scope: Scope): Scope {
  const thing = attributeThing(STATUS);
  const steps = scope[thing];
  return Array.isArray(steps) ? { ...scope, [thing]: steps.map(keyNow).sort() } : scope;
}

/** The member's filters, as kept: none until they filter, or in another organisation than the one they were chosen in. */
export function keptScope(): Scope {
  try {
    const kept = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as { of?: string; scope?: Scope };
    return kept.of === where() && kept.scope && typeof kept.scope === 'object' ? withKeysNow(kept.scope) : {};
  } catch {
    return {};
  }
}

function keep(scope: Scope): void {
  try {
    if (hasScope(scope)) localStorage.setItem(STORAGE_KEY, JSON.stringify({ of: where(), scope }));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Without storage the member's filters are not kept: each board shows its own.
  }
}

/** Forgets the member's filters: they removed them, kept them on a board, or signed out. */
export const forgetScope = (): void => keep({});

/** What a board has of its own, by where it comes from: the process nothing, a step its step, a board kept its filter, a sub-board its board's and its value. */
function ownOf(origin: BoardOrigin, board?: Board): BoardFilter {
  if ('step' in origin) return origin.step === 'all' ? {} : definitionOfStep(stepOf(origin.step)).filter;
  if (!board) return {};
  return origin.part === undefined ? board.filter : definitionOfPart(board, origin.part).filter;
}

/** What makes a board what it is, which the member's filters leave as it is: the step of a step, the attribute a sub-board is a value of, or its mailbox. */
function fixedOf(origin: BoardOrigin, board?: Board): string[] {
  if ('step' in origin) return origin.step === 'all' ? [] : [attributeThing(STATUS)];
  if (origin.part === undefined || !board?.split) return [];
  return [board.split.attribute === BY_MAILBOX ? 'mailbox' : attributeThing(board.split.attribute)];
}

/** A board on screen: its own filter, and what makes it. */
export const ownAndFixed = ({ definition: { origin }, kept }: BoardOnScreen): { own: BoardFilter; fixed: string[] } =>
  'step' in origin ? { own: ownOf(origin), fixed: fixedOf(origin) } : { own: kept?.filter ?? {}, fixed: fixedOf(origin, kept) };

/** The member changed the filter of a board on screen to `shown`: what they now have as their own filters is kept. */
export function rescope(board: BoardOnScreen, shown: BoardFilter): void {
  const { own, fixed } = ownAndFixed(board);
  keep(rescoped(keptScope(), own, shown, fixed));
}

/** The board kept an address names, as the menu knows it, asked again once when the menu does not. */
const boardAt = async (id: number): Promise<Board | undefined> => session.boards.find((b) => b.id === id) ?? (await refreshBoards()).find((b) => b.id === id);

/** A filter as an address says it of a board (filterSaidBy): of a step, without its step; of a board kept, nothing while it is its own. */
function asSaid(origin: BoardOrigin, own: BoardFilter, filter: BoardFilter): BoardFilter {
  if ('step' in origin) return origin.step === 'all' ? filter : withoutStep(filter);
  return sameFilter(own, filter) ? {} : filter;
}

/**
 * The filter a board is shown with, as its address would say it: the one its address says, when it says one; otherwise, its own with
 * the member's filters, when they have some; otherwise nothing, which leaves the board its own.
 */
export async function filterShown(origin: BoardOrigin, query: URLSearchParams): Promise<BoardFilter> {
  const scope = keptScope();
  if (query.has('filter') || !hasScope(scope)) return filterAt(query);
  const board = 'board' in origin ? await boardAt(origin.board) : undefined;
  if ('board' in origin && !board) return {};
  const own = ownOf(origin, board);
  return asSaid(origin, own, scoped(own, scope, fixedOf(origin, board)));
}
