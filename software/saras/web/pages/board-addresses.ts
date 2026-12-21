// The addresses of the boards. One the workflow gives is at the address of its step (`#/inbox`), or at `#/process` for every step
// at once, with a thread of it open after it (`#/inbox/12`); one a member kept is at its number (`#/boards/3`), a sub-board of it by its value
// (`?part=2`: decision 0117), with a thread of it open in its query (`?thread=12`). After the `?`, either way: what is searched, the emails unfolded of the thread open, and the new email written
// there (`?new`, or `?new=ours` for a thread that begins in that step: decision 0075; `?new=12` for the one of that number, once it is kept).

import type { BoardOrigin } from '../../shared/board-definition.ts';
import { keyNow } from '../../shared/workflow.ts';
import type { StepKey } from '../../shared/workflow.ts';

/** Where the board of each step is, and of every step at once: addresses older than the names of the steps (decision 0050). */
const PATHS: Record<StepKey | 'all', string> = { sort: 'to-sort', ours: 'inbox', waiting: 'replied', closed: 'no-reply', dropped: 'ignored', all: 'process' };

/** Where the process searched was before it had a column per step: an address kept still leads to it. */
const SEARCH = 'search';

/** What an address says of the new email written on its board: the number of one that is kept; else the step the thread of one that is begun begins in, or nothing. */
export const NEW = 'new';

/** The number of the new email an address names, when it names one that is kept. */
export const numberOfNew = (composing: string | null): number | undefined => (composing && /^\d+$/.test(composing) ? Number(composing) : undefined);

/** An address, as the application reads it (navigation.ts). */
export interface Place {
  page: string;
  id: number | null;
  query: URLSearchParams;
}

/** What an address says of the board it names: the thread open, what is searched, and the emails unfolded of that thread. */
export interface Open {
  threadId: number | null;
  search: string;
  opened: number[] | null;
  /** The new email written on the board, while no thread is open: its number once it is kept, else the step its thread begins in, blank when the board says it; `null`, none is written. */
  composing: string | null;
}

/** What names a sub-board in the query of the address of its board: its value. */
const PART = 'part';

/** The board an address names, when it names one: by the address of its step, or by its number, and then the sub-board its query names. */
export function originAt({ page, id, query }: Pick<Place, 'page' | 'id'> & { query?: URLSearchParams }): BoardOrigin | null {
  const step = (Object.keys(PATHS) as (StepKey | 'all')[]).find((key) => PATHS[key] === page);
  if (step) return { step };
  if (page === SEARCH) return { step: 'all' };
  if (page !== 'boards' || !id) return null;
  const part = query?.get(PART);
  return part ? { board: id, part } : { board: id };
}

/** The emails unfolded, as the address says them: a list of numbers, comma-separated. */
export const openedOf = (value: string | null): number[] | null => (value === null ? null : value.split(',').map(Number).filter((id) => Number.isInteger(id) && id > 0));

/** The new email an address says, by its number or the step it begins in: an old key of a step, of an address kept, is its new one. */
const composedAt = (value: string | null): string | null => (value === null ? null : keyNow(value));

/** What the address of a board says of it. */
export const openAt = (origin: BoardOrigin, { id, query }: Pick<Place, 'id' | 'query'>): Open => ({
  threadId: 'board' in origin ? Number(query.get('thread')) || null : id,
  search: query.get('search') ?? '',
  opened: openedOf(query.get('open')),
  composing: composedAt(query.get(NEW)),
});

/** What an address says after its `?`: what is searched, and the emails unfolded of the thread open; `more` first. */
export const queryOf = (search: string, opened: number[] | null = null, more: Record<string, string> = {}): string => {
  const params = new URLSearchParams(more);
  if (search) params.set('search', search);
  if (opened) params.set('open', opened.join(','));
  const query = params.toString();
  return query ? `?${query}` : '';
};

/** The address of a board, as searched; of one of its threads open; and of the emails of that thread unfolded, with `more` said after its `?`. */
export function boardHref(origin: BoardOrigin, search = '', threadId?: number, opened: number[] | null = null, more: Record<string, string> = {}): string {
  if ('board' in origin) {
    const named = { ...(origin.part ? { [PART]: origin.part } : {}), ...(threadId ? { thread: String(threadId) } : {}), ...more };
    return `#/boards/${origin.board}${queryOf(search, opened, named)}`;
  }
  return `#/${PATHS[origin.step]}${threadId ? `/${threadId}` : ''}${queryOf(search, opened, more)}`;
}

/** The address of the form that changes a board: of one a member kept. What the workflow gives has none. */
export const editHref = (origin: BoardOrigin): string | null => ('board' in origin ? `#/boards/edit/${origin.board}` : null);

/**
 * Where a new email is written from an address: on the board it names, as it is filtered, else on `home`; for a thread that begins in
 * `step`, or where the board says. The board stays the one on screen: the new email opens over it.
 */
export function composingAt(place: Pick<Place, 'page' | 'id' | 'query'>, home: BoardOrigin, step = ''): string {
  const origin = originAt(place);
  const filter = origin && place.query.get('filter');
  return boardHref(origin ?? home, '', undefined, null, { ...(filter ? { filter } : {}), [NEW]: step });
}
