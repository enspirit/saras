// What is done with what the member filters a board on, at the foot of the menu of the filters, on a wide screen as on a phone: once
// they filter it otherwise than its own, *Save to this board*, on a board kept they manage that is not a sub-board (whose filter is its
// board's); on any other, *Create a board*, which opens the form of a new one with that filter.

import { editBoard } from '../api/boards.ts';
import { t } from '../i18n.ts';
import { goTo } from '../navigation.ts';
import { run } from '../operation.ts';
import { refreshBoards } from '../session.ts';
import type { FilterKeeping } from '../ui/molecules/filter-bar.ts';
import { boardHref } from './board-addresses.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { isPart } from './boards-on-screen.ts';
import { hasScope, overridden } from './filter-scope.ts';
import { forgetScope, ownAndFixed } from './filters-kept.ts';
import { filterQuery } from './process-filter.ts';

/** A board kept, filtered otherwise on screen, keeps that filter: it is shown again as kept, and what the member had filtered on is theirs no more. */
async function save({ kept: board, definition: { filter } }: BoardOnScreen): Promise<void> {
  if (!board) return;
  await run(editBoard, board.id, { name: board.name, shared: board.shared, mode: board.mode, filter, ...(board.split ? { split: board.split } : {}) });
  forgetScope();
  await refreshBoards();
  location.hash = boardHref({ board: board.id });
}

/** What the foot of the menu of the filters offers to keep: nothing while the board shows its own filter. */
export function keepingOf(board: BoardOnScreen): FilterKeeping | undefined {
  const { own, fixed } = ownAndFixed(board);
  if (!hasScope(overridden(own, board.definition.filter, fixed))) return undefined;
  if (board.kept && board.canManage && !isPart(board)) return { label: t('boards.filterSave'), onPick: () => void save(board) };
  const query = new URLSearchParams(filterQuery(board.definition.filter));
  return { label: t('boards.keep'), title: t('boards.keepHint'), onPick: () => goTo(`#/boards/new?${query}`) };
}
