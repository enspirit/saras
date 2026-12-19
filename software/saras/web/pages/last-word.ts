// Whose turn it is, as the filters of a board offer it: them, us, and a reply being written, in the words a card says it
// with. The choice is kept in the address, as the rest of the filter is, and the board is read again.

import type { BoardOnScreen } from './boards-on-screen.ts';
import { turnSaid } from './process-filter.ts';
import type { Turn } from './process-filter.ts';

/** The turns, in their order: everyone first, which is no filter. */
export const TURNS: Turn[] = ['', 'theirs', 'ours', 'drafting'];

/** Whether a turn has nothing to choose on a board: a reply being written where the server said that none is, whoever wrote last, unless that is what is shown. The menu leaves it out. */
export const nothingIn = ({ drafts, definition: { filter } }: BoardOnScreen, turn: Turn): boolean =>
  turn === 'drafting' && drafts === 0 && turnSaid(filter) !== 'drafting';

/** A board whose new emails being written count as replies being written: their cards say *We are drafting* too. */
export const withWriting = (board: BoardOnScreen, writing: number): BoardOnScreen =>
  (board.drafts === undefined ? board : { ...board, drafts: board.drafts + writing });
