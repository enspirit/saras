// Whose turn it is, on a list: everyone, them, us, and a reply being written, as a small switch under its title. The
// kanban of the process says it in long words, where it is met first; a list reminds it in short ones. The choice is
// kept in the address, as the rest of the filter is, and the list is read again.

import { t } from '../i18n.ts';
import { boardHref } from './board-addresses.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { filterSaidBy, turnSaid, withTurn } from './process-filter.ts';
import type { Turn } from './process-filter.ts';
import { Segmented } from '../ui/molecules/segmented.ts';

/** The short words of the switch, which stand on a line of small controls. */
const WORDS: Record<Turn, string> = { '': 'boards.listEither', theirs: 'boards.listTheirs', ours: 'boards.listOurs', drafting: 'boards.listDrafting' };

/** The turns a switch can offer, in its order. */
const TURNS: Turn[] = ['', 'theirs', 'ours', 'drafting'];

/**
 * The turns a switch offers on a board: the four, but a reply being written where the server said that none is, whoever wrote last, unless
 * that is what is shown. The others stay whatever is shown: a choice that came and went with them would move under the pointer.
 */
export const turnsOffered = ({ drafts, definition: { filter } }: BoardOnScreen): Turn[] =>
  TURNS.filter((turn) => turn !== 'drafting' || drafts !== 0 || turnSaid(filter) === 'drafting');

/** The switch of a list, as searched: the rest of its filter stays as it is. */
export function lastWordOnList(board: BoardOnScreen, search: string): HTMLElement {
  const { definition, kept } = board;
  const { origin, filter } = definition;
  const show = (turn: string): void => void (location.hash = boardHref(origin, search, undefined, null, filterSaidBy({ ...definition, filter: withTurn(filter, turn as Turn) }, kept?.filter)));
  return Segmented(turnsOffered(board).map((turn) => ({ value: turn, label: t(WORDS[turn]) })), {
    current: turnSaid(filter), label: t('boards.lastWord'), small: true, onChoose: show,
  });
}
