// The filter of the process, as its address says it: the kanban of every step shows the threads a filter keeps, the same
// piece of data as the filter of a board, so that what is filtered there is kept as a board without saying it again.

import type { BoardDefinition } from '../../shared/board-definition.ts';
import { STATUS } from '../../shared/attribute.ts';
import type { BoardFilter, LastWord, SomeOf, WhoseTurn } from '../../shared/board.ts';
import { keyNow } from '../../shared/workflow.ts';

/** A filter, or a part of it, said one way only: its keys in order, the values of each in order, so that two filters that say the same read the same. */
const tidy = (said: unknown): unknown => {
  if (Array.isArray(said)) return said.map(tidy).sort((one, other) => JSON.stringify(one).localeCompare(JSON.stringify(other)));
  if (!said || typeof said !== 'object') return said;
  return Object.fromEntries(Object.entries(said).sort(([one], [other]) => one.localeCompare(other)).map(([key, value]) => [key, tidy(value)]));
};

/** Whether two filters say the same, whatever the order their conditions and values were chosen in. */
export const sameFilter = (one: BoardFilter | undefined, other: BoardFilter | undefined): boolean => JSON.stringify(tidy(one ?? {})) === JSON.stringify(tidy(other ?? {}));

/** Whether a filter says anything. */
export const isFiltered = (filter: BoardFilter): boolean => Object.keys(filter).length > 0;

/** A filter whose steps are named as today: an address kept before decision 0131 says the old keys. */
function withKeysNow(filter: BoardFilter): BoardFilter {
  const steps = filter.attributes?.[STATUS];
  if (!Array.isArray(steps)) return filter;
  return { ...filter, attributes: { ...filter.attributes, [STATUS]: steps.map((key) => (typeof key === 'string' ? keyNow(key) : key)) as SomeOf<string> } };
}

/** The filter an address says after its `?`; none when it says none, or what is no filter: the server refuses what is not one. */
export function filterAt(query: URLSearchParams): BoardFilter {
  try {
    const said: unknown = JSON.parse(query.get('filter') ?? '{}');
    return said && typeof said === 'object' && !Array.isArray(said) ? withKeysNow(said as BoardFilter) : {};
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

/** Whether what is kept was read, as the menu says it, one choice at a time: everything (blank), what is unread, or what is read. */
export type Reading = '' | 'unread' | 'read';

/** What each is called, a translation key. */
export const READING_NAMES: Record<Exclude<Reading, ''>, string> = { unread: 'boards.reading.unread', read: 'boards.reading.read' };

export const readingSaid = ({ unread }: BoardFilter): Reading => (unread === undefined ? '' : unread ? 'unread' : 'read');

/** A filter whose reading is the one chosen, and nothing else of it. */
export const withReading = ({ unread: _, ...others }: BoardFilter, reading: Reading): BoardFilter => (reading ? { ...others, unread: reading === 'unread' } : others);

/** A filter without the step it is of: the list of a step says that by its address. */
export function withoutStep({ attributes, ...others }: BoardFilter): BoardFilter {
  const { [STATUS]: _, ...rest } = attributes ?? {};
  return Object.keys(rest).length ? { ...others, attributes: rest as BoardFilter['attributes'] } : others;
}

/** The same filter, of one step only. */
export const withStep = (filter: BoardFilter, step: string): BoardFilter => ({ ...filter, attributes: { ...filter.attributes, [STATUS]: [step] } }) as BoardFilter;

/** What the address of a board says of its filter: that of the process, and of a step but the step, which the member says there; of a board kept, the filter on screen once it is no longer the one kept. */
export function filterSaidBy({ origin, filter }: BoardDefinition, kept?: BoardFilter): Record<string, string> {
  if ('board' in origin) return kept && !sameFilter(kept, filter) ? filterQuery(filter) : {};
  return filterQuery(origin.step === 'all' ? filter : withoutStep(filter));
}

/** Whether a filter says more than whose turn it is: the server then reads it as it reads the process. */
export const saysMore = (filter: BoardFilter): boolean => !sameFilter(withoutStep(filter), turnOf(filter));
