// How the process is shown, as the member chose in this browser: a kanban, a column per step, or one list of every step
// (decision 0110). A button in its head turns one into the other; searched, it is a list either way, and so it is on a small screen,
// whose head has no such button.

import type { BoardOrigin } from '../../shared/board-definition.ts';
import { t } from '../i18n.ts';
import { showPage } from '../navigation.ts';
import { Button } from '../ui/atoms/button.ts';
import { WideOnly } from '../ui/atoms/wide-only.ts';

const STORAGE_KEY = 'saras.process';

/** Whether the process is a list: on a small screen, which has no room for a kanban, always; otherwise when the member chose it, a kanban until they do. */
export function processAsList(): boolean {
  if (matchMedia('(max-width: 860px)').matches) return true;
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

/** The button that shows the process the other way, at the end of its head, on a wide screen only; nothing on another board. */
export function processToggle(origin: BoardOrigin, list: boolean, href: string): HTMLSpanElement | null {
  if (!('step' in origin) || origin.step !== 'all') return null;
  const label = t(list ? 'boards.showAsKanban' : 'boards.showAsList');
  return WideOnly(Button(label, { variant: 'ghost', icon: list ? 'kanban' : 'list', iconOnly: true, onClick: () => showProcessAs(!list, href) }));
}
