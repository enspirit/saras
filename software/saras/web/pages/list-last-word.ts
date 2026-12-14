// Who wrote last, on the list of a step: everyone, them, us, as a small switch beside its search. The kanban of the
// process says it in long words, where it is met first; a list reminds it in short ones. The choice is kept in the
// address, as the filter of the process is, and the list is read again.

import { LAST_WORDS } from '../../shared/board.ts';
import type { LastWord } from '../../shared/board.ts';
import { t } from '../i18n.ts';
import { boardHref } from './board-addresses.ts';
import type { BoardOnScreen } from './boards-on-screen.ts';
import { filterQuery } from './process-filter.ts';
import { Segmented } from '../ui/molecules/segmented.ts';

/** The short words of the switch, which stand on a line of small controls. */
const WORDS = { theirs: 'boards.listTheirs', ours: 'boards.listOurs' } as const;

/** The switch of a list of a step, as searched; a board kept has none: its filter says who wrote last, if anything. */
export function lastWordOnList({ definition: { origin, filter } }: BoardOnScreen, search: string): HTMLElement | null {
  if ('board' in origin) return null;
  const show = (word: string): void => void (location.hash = boardHref(origin, search, undefined, null, filterQuery(word ? { lastWord: word as LastWord } : {})));
  return Segmented([{ value: '', label: t('boards.listEither') }, ...LAST_WORDS.map((word) => ({ value: word, label: t(WORDS[word]) }))], {
    current: filter.lastWord ?? '', label: t('boards.lastWord'), small: true, onChoose: show,
  });
}
