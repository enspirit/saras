// Whose turn it is, on the list of a step: everyone, them, us, and a reply being written, as a small switch beside its
// search. The kanban of the process says it in long words, where it is met first; a list reminds it in short ones. The
// choice is kept in the address, as the filter of the process is, and the list is read again.

import type { ThreadSummary } from '../../shared/email.ts';
import { t } from '../i18n.ts';
import { boardHref } from './board-addresses.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { filterQuery, turnOf, turnSaid, withTurn } from './process-filter.ts';
import type { Turn } from './process-filter.ts';
import { isDrafting } from './thread-entry.ts';
import { Segmented } from '../ui/molecules/segmented.ts';

/** The short words of the switch, which stand on a line of small controls. */
const WORDS: Record<Turn, string> = { '': 'boards.listEither', theirs: 'boards.listTheirs', ours: 'boards.listOurs', drafting: 'boards.listDrafting' };

/** The turns a switch offers: a reply being written only where one is, or while it is what is shown. */
export const turnsOffered = (current: Turn, threads: ThreadSummary[]): Turn[] =>
  current === 'drafting' || threads.some(isDrafting) ? ['', 'theirs', 'ours', 'drafting'] : ['', 'theirs', 'ours'];

/** The switch of a list of a step, as searched; a board kept has none: its filter says whose turn, if anything. */
export function lastWordOnList({ definition: { origin, filter } }: BoardOnScreen, search: string, threads: ThreadSummary[]): HTMLElement | null {
  if ('board' in origin) return null;
  const show = (turn: string): void => void (location.hash = boardHref(origin, search, undefined, null, filterQuery(turnOf(withTurn(filter, turn as Turn)))));
  return Segmented(turnsOffered(turnSaid(filter), threads).map((turn) => ({ value: turn, label: t(WORDS[turn]) })), {
    current: turnSaid(filter), label: t('boards.lastWord'), small: true, onChoose: show,
  });
}
