// The boxes an email stands in, one per step of the workflow: to sort, in our camp, in their camp, solved, archived.

import type { BoardMode } from '../../shared/board.ts';
import type { Box } from '../../shared/email.ts';
import { STEPS } from '../../shared/workflow.ts';
import type { IconName } from '../ui/atoms/icon.ts';

/** A box of the mailbox: its API id, its URL path and its wording. */
export interface BoxOnScreen {
  id: Box;
  path: string;
  /** Translation keys of its name and of the text shown when it is empty. */
  label: string;
  empty: string;
  /** Translation key of what the box is for, said while no email of it is open. */
  about?: string;
  icon: IconName;
}

/** A box, or every box at once. */
export type ListOnScreen = Omit<BoxOnScreen, 'id'> & { id: Box | 'all' };

/** The glyph a step is shown with, as the workflow declares it (shared/workflow.ts). */
const iconOfStep = (key: string): IconName => STEPS.find((step) => step.key === key)!.icon as IconName;

/** The glyph of a board, by the way it shows its threads: in the menu, and on the board itself. */
export const iconOfBoard = ({ mode }: { mode: BoardMode }): IconName => (mode === 'kanban' ? 'kanban' : 'list');

export const BOXES_ON_SCREEN: BoxOnScreen[] = [
  { id: 'sort', path: 'to-sort', label: 'box.sort.label', empty: 'box.sort.empty', about: 'box.sort.about', icon: iconOfStep('sort') },
  { id: 'todo', path: 'inbox', label: 'box.todo.label', empty: 'box.todo.empty', about: 'box.todo.about', icon: iconOfStep('todo') },
  { id: 'sent', path: 'replied', label: 'box.sent.label', empty: 'box.sent.empty', about: 'box.sent.about', icon: iconOfStep('sent') },
  { id: 'none', path: 'no-reply', label: 'box.none.label', empty: 'box.none.empty', about: 'box.none.about', icon: iconOfStep('none') },
  { id: 'ignored', path: 'ignored', label: 'box.ignored.label', empty: 'box.ignored.empty', about: 'box.ignored.about', icon: iconOfStep('ignored') },
];

/** Every box at once: where a search goes beyond the box it was made in. In no menu. */
export const EVERY_BOX: ListOnScreen = { id: 'all', path: 'search', label: 'box.all.label', empty: 'box.all.empty', icon: 'search' };
