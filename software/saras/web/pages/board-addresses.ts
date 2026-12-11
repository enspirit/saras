// The addresses of the boards. One the workflow gives is at the address of its step (`#/inbox`), or at `#/process` for every step
// at once, with a thread of it open after it (`#/inbox/12`); one a member kept is at its number (`#/boards/3`), with a thread of it open in its query
// (`?thread=12`). After the `?`, either way: what is searched, and the emails unfolded of the thread open.

import type { BoardOrigin } from '../../shared/board-definition.ts';
import type { StepKey } from '../../shared/workflow.ts';

/** Where the board of each step is, and of every step at once: addresses older than the names of the steps (decision 0050). */
const PATHS: Record<StepKey | 'all', string> = { sort: 'to-sort', todo: 'inbox', sent: 'replied', none: 'no-reply', ignored: 'ignored', all: 'process' };

/** Where the process searched was before it had a column per step: an address kept still leads to it. */
const SEARCH = 'search';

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
}

/** The board an address names, when it names one: by the address of its step, or by its number. */
export function originAt({ page, id }: Pick<Place, 'page' | 'id'>): BoardOrigin | null {
  const step = (Object.keys(PATHS) as (StepKey | 'all')[]).find((key) => PATHS[key] === page);
  if (step) return { step };
  if (page === SEARCH) return { step: 'all' };
  return page === 'boards' && id ? { board: id } : null;
}

/** The emails unfolded, as the address says them: a list of numbers, comma-separated. */
export const openedOf = (value: string | null): number[] | null => (value === null ? null : value.split(',').map(Number).filter((id) => Number.isInteger(id) && id > 0));

/** What the address of a board says of it. */
export const openAt = (origin: BoardOrigin, { id, query }: Pick<Place, 'id' | 'query'>): Open => ({
  threadId: 'board' in origin ? Number(query.get('thread')) || null : id,
  search: query.get('search') ?? '',
  opened: openedOf(query.get('open')),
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
  if ('board' in origin) return `#/boards/${origin.board}${queryOf(search, opened, threadId ? { thread: String(threadId), ...more } : more)}`;
  return `#/${PATHS[origin.step]}${threadId ? `/${threadId}` : ''}${queryOf(search, opened, more)}`;
}

/** The address of the form that changes a board: of one a member kept. What the workflow gives has none. */
export const editHref = (origin: BoardOrigin): string | null => ('board' in origin ? `#/boards/edit/${origin.board}` : null);
