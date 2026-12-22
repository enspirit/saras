// How a board is shown, as the member chose in this browser: a kanban, a column per step, or one list. The process starts as a list
// (decision 0144), a step as a list, a board kept or one of its sub-boards as its definition says; a choice of the menu ⋯ of every head turns one into the
// other, and this browser keeps it for that board (decisions 0110, 0140). Searched, a board is a list either way. On a small screen, whose
// menu has no such choice, the process and a step are lists, and a board kept is shown as its definition says.

import type { BoardOrigin } from '../../shared/board-definition.ts';
import type { BoardMode } from '../../shared/board.ts';
import { t } from '../i18n.ts';
import { showPage, smallScreen } from '../navigation.ts';
import type { MenuChoice } from '../ui/molecules/menu.ts';

/** Where the choice of the process was kept before every board had one: it still is. */
const PROCESS_KEY = 'saras.process';
const BOARDS_KEY = 'saras.shown';

const isProcess = (origin: BoardOrigin): boolean => 'step' in origin && origin.step === 'all';

/** The choices this browser keeps, by the board they are of. */
function kept(): Record<string, BoardMode> {
  try {
    return JSON.parse(localStorage.getItem(BOARDS_KEY) ?? '{}') as Record<string, BoardMode>;
  } catch {
    return {};
  }
}

function chosen(origin: BoardOrigin): BoardMode | undefined {
  try {
    if (isProcess(origin)) return (localStorage.getItem(PROCESS_KEY) as BoardMode | null) ?? undefined;
  } catch {
    return undefined;
  }
  return kept()[JSON.stringify(origin)];
}

/** How a board is shown, unsearched: as the member chose it in this browser, else as it is, `own`. A small screen has no room for the kanban of the process or of a step. */
export function shownAs(origin: BoardOrigin, own: BoardMode): BoardMode {
  if (smallScreen()) return 'board' in origin ? own : 'list';
  return chosen(origin) ?? own;
}

/** How the process is shown until a member chooses: the boards an organisation is furnished with are where one works by column (decision 0144). */
export const PROCESS_STARTS: BoardMode = 'list';

/** Whether the process is a list: on a small screen always; otherwise until the member chooses the kanban. */
export const processAsList = (): boolean => shownAs({ step: 'all' }, PROCESS_STARTS) === 'list';

/** Keeps the choice, and leads to the board, shown so: unsearched, with no thread open, as filtered. */
function showAs(origin: BoardOrigin, mode: BoardMode, href: string): void {
  try {
    if (isProcess(origin)) localStorage.setItem(PROCESS_KEY, mode);
    else localStorage.setItem(BOARDS_KEY, JSON.stringify({ ...kept(), [JSON.stringify(origin)]: mode }));
  } catch {
    // Without storage the choice is not kept: the board is shown as it is.
  }
  if (location.hash === href) showPage();
  else location.hash = href;
}

/** The choice of the menu ⋯ that shows a board the other way, on every board, on a wide screen only. */
export function shownToggle(origin: BoardOrigin, list: boolean, href: string): MenuChoice[] {
  if (smallScreen()) return [];
  return [{ label: t(list ? 'boards.showAsKanban' : 'boards.showAsList'), icon: list ? 'kanban' : 'list', onPick: () => showAs(origin, list ? 'kanban' : 'list', href) }];
}
