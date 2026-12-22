// How the process is shown, as the member chose in this browser: a kanban, a column per step, or one list of every step
// (decision 0110). A choice of the menu ⋯ of its head turns one into the other; searched, it is a list either way, and so it is on a
// small screen, whose menu has no such choice.

import type { BoardOrigin } from '../../shared/board-definition.ts';
import { t } from '../i18n.ts';
import { showPage, smallScreen } from '../navigation.ts';
import type { MenuChoice } from '../ui/molecules/menu.ts';

const STORAGE_KEY = 'saras.process';

/** Whether the process is a list: on a small screen, which has no room for a kanban, always; otherwise when the member chose it, a kanban until they do. */
export function processAsList(): boolean {
  if (smallScreen()) return true;
  try {
    return localStorage.getItem(STORAGE_KEY) === 'list';
  } catch {
    return false;
  }
}

/** Keeps the choice, and leads to the process, shown so: unsearched, with no thread open, as filtered. */
function showProcessAs(list: boolean, href: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, list ? 'list' : 'kanban');
  } catch {
    // Without storage the choice is not kept: the process is a kanban.
  }
  if (location.hash === href) showPage();
  else location.hash = href;
}

/** The choice of the menu ⋯ that shows the process the other way, on a wide screen only; none on another board. */
export function processToggle(origin: BoardOrigin, list: boolean, href: string): MenuChoice[] {
  if (!('step' in origin) || origin.step !== 'all' || smallScreen()) return [];
  return [{ label: t(list ? 'boards.showAsKanban' : 'boards.showAsList'), icon: list ? 'kanban' : 'list', onPick: () => showProcessAs(!list, href) }];
}
