// How the process is shown, as the member chose in this browser: a kanban, a column per step, or one list of every step
// (decision 0110). A button in its head turns one into the other; searched, it is a list either way.

import type { BoardOrigin } from '../../shared/board-definition.ts';
import { t } from '../i18n.ts';
import { showPage } from '../navigation.ts';
import { Button } from '../ui/atoms/button.ts';

const STORAGE_KEY = 'saras.process';

/** Whether the member chose to see the process as a list; a kanban until they do. */
export function processAsList(): boolean {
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

/** The button that shows the process the other way, at the end of its head; nothing on another board. */
export function processToggle(origin: BoardOrigin, list: boolean, href: string): HTMLButtonElement | null {
  if (!('step' in origin) || origin.step !== 'all') return null;
  const label = t(list ? 'boards.showAsKanban' : 'boards.showAsList');
  return Button(label, { variant: 'ghost', icon: list ? 'kanban' : 'list', iconOnly: true, onClick: () => showProcessAs(!list, href) });
}
