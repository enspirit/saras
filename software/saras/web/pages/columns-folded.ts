// The columns of a kanban that the filters of its board leave out: folded at first, as they hold nothing the board shows, yet a card
// is still dropped on one. A column a member unfolds stays so on that board while the page lives; one that holds a card, a new email
// begun in its step, is not folded.

import { keepsStep } from '../../shared/board-definition.ts';
import type { StepKey } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
import type { KanbanFold } from '../ui/organisms/kanban.ts';
import { hrefOf } from './boards-on-screen.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';

/** The columns a member unfolded: by the address of their board, and their step. */
const unfolded = new Set<string>();

/** How the column of a step folds on a board, if the filters of the board leave the step out; `holding`, whether it holds a card. */
export function foldOf(board: BoardOnScreen, step: StepKey, holding: boolean): KanbanFold | undefined {
  if (keepsStep(board.definition, step)) return undefined;
  const key = `${hrefOf(board)} ${step}`;
  const onFold = (folded: boolean): void => {
    if (folded) unfolded.delete(key);
    else unfolded.add(key);
  };
  return { folded: !holding && !unfolded.has(key), why: t('boards.columnLeftOut'), unfold: t('boards.columnUnfold'), fold: t('boards.columnFold'), onFold };
}
