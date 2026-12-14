// The filter of the process, as its address says it: the kanban of every step shows the threads a filter keeps, the same
// piece of data as the filter of a board, so that what is filtered there is kept as a board without saying it again.

import type { BoardDefinition } from '../../shared/board-definition.ts';
import type { BoardFilter } from '../../shared/board.ts';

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

/** What the address of a board says of its filter: that of the process, which is the member's to say there; of a step, who wrote last, which the member says on its list; a board kept has its own. */
export function filterSaidBy({ origin, filter }: BoardDefinition): Record<string, string> {
  if ('board' in origin) return {};
  return origin.step === 'all' ? filterQuery(filter) : filterQuery(filter.lastWord ? { lastWord: filter.lastWord } : {});
}
