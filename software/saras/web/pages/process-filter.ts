// The filter of the process, as its address says it: the kanban of every step shows the threads a filter keeps, the same
// piece of data as the filter of a board, so that what is filtered there is kept as a board without saying it again.

import type { BoardDefinition } from '../../shared/board-definition.ts';
import type { BoardFilter, LastWord, WhoseTurn } from '../../shared/board.ts';

/** Whether a filter says anything. */
export const isFiltered = (filter: BoardFilter): boolean => Object.keys(filter).length > 0;

/** The filter an address says after its `?`; none when it says none, or what is no filter: the server refuses what is not one. */
export function filterAt(query: URLSearchParams): BoardFilter {
  try {
    const said: unknown = JSON.parse(query.get('filter') ?? '{}');
    return said && typeof said === 'object' && !Array.isArray(said) ? (said as BoardFilter) : {};
  } catch {
    return {};
  }
}

/** What an address says of a filter after its `?`: nothing, when the filter says nothing. */
export const filterQuery = (filter: BoardFilter): Record<string, string> => (isFiltered(filter) ? { filter: JSON.stringify(filter) } : {});

/** Whose turn it is, of what a filter says: who wrote last, whether we are writing. */
export const turnOf = ({ lastWord, drafting }: BoardFilter): WhoseTurn => ({ ...(lastWord ? { lastWord } : {}), ...(drafting === undefined ? {} : { drafting }) });

/** Whose turn it is, as a switch says it, one choice at a time: everyone (blank), them, us, or a reply being written. */
export type Turn = '' | LastWord | 'drafting';

export const turnSaid = ({ lastWord, drafting }: BoardFilter): Turn => (drafting ? 'drafting' : (lastWord ?? ''));

/** A filter whose turn is the one chosen on a switch, and nothing else of it. */
export function withTurn({ lastWord: _, drafting: __, ...others }: BoardFilter, turn: Turn): BoardFilter {
  if (!turn) return others;
  return turn === 'drafting' ? { ...others, drafting: true } : { ...others, lastWord: turn };
}

/** What the address of a board says of its filter: that of the process, which is the member's to say there; of a step, whose turn it is, which the member says on its list; of a board kept, the filter on screen once it is no longer the one kept. */
export function filterSaidBy({ origin, filter }: BoardDefinition, kept?: BoardFilter): Record<string, string> {
  if ('board' in origin) return kept && JSON.stringify(kept) !== JSON.stringify(filter) ? filterQuery(filter) : {};
  return filterQuery(origin.step === 'all' ? filter : turnOf(filter));
}
