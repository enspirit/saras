// The member's own filters, carried from board to board (decision 0118): what they added to the filter a board has of its own,
// or changed of it. A board's own filter is not one of theirs: the process has none, a step its step, a board kept the filter it
// was kept with, a sub-board its board's and its value. What makes a board what it is, the step of a step or the value of a
// sub-board, the member's filters leave as it is. These are the decisions alone; what keeps them is filters-kept.ts.

import type { BoardFilter } from '../../shared/board.ts';
import { readingSaid, turnSaid, withReading, withTurn } from './process-filter.ts';
import type { Reading, Turn } from './process-filter.ts';

/**
 * A filter said thing by thing: an attribute by `attribute:` and its key, `mailbox`, `turn` (who wrote last, or that a reply is
 * drafted), `reading` (unread, or read), each with its values in order. A thing with no value is not filtered on.
 */
export type Said = Record<string, string[]>;

/** The member's filters: what they chose of each thing they filtered on otherwise than a board, none chosen of one when they took it away. */
export type Scope = Said;

const ATTRIBUTE = 'attribute:';

/** The thing an attribute is, by its key: what a step or a sub-board is made by is named so. */
export const attributeThing = (key: string): string => `${ATTRIBUTE}${key}`;

/** A filter, thing by thing. */
export function saidOf(filter: BoardFilter): Said {
  const values: [string, string[]][] = Object.entries(filter.attributes ?? {}).map(([key, chosen]) => [attributeThing(key), [...chosen]]);
  const [turn, reading] = [turnSaid(filter), readingSaid(filter)];
  values.push(['mailbox', (filter.mailbox ?? []).map(String)], ['turn', turn ? [turn] : []], ['reading', reading ? [reading] : []]);
  return Object.fromEntries(values.filter(([, chosen]) => chosen.length).map(([thing, chosen]) => [thing, chosen.sort()]));
}

/** The filter a thing-by-thing one says, without what has no value. */
export function filterOf(said: Said): BoardFilter {
  const attributes = Object.entries(said).filter(([thing, values]) => thing.startsWith(ATTRIBUTE) && values.length).map(([thing, values]) => [thing.slice(ATTRIBUTE.length), values]);
  const mailbox = (said.mailbox ?? []).map(Number);
  const filter = { ...(attributes.length ? { attributes: Object.fromEntries(attributes) } : {}), ...(mailbox.length ? { mailbox } : {}) } as BoardFilter;
  return withReading(withTurn(filter, (said.turn?.[0] ?? '') as Turn), (said.reading?.[0] ?? '') as Reading);
}

const same = (one: string[] = [], other: string[] = []): boolean => one.join('\n') === other.join('\n');

/** The filter a board shows with the member's: its own, each thing theirs says replaced by what they chose, but what makes the board (`fixed`). */
export function scoped(own: BoardFilter, scope: Scope, fixed: string[] = []): BoardFilter {
  const said = saidOf(own);
  for (const [thing, values] of Object.entries(scope)) if (!fixed.includes(thing)) said[thing] = values;
  return filterOf(said);
}

/** What of the filter shown is the member's and not the board's: each thing it says otherwise than the board's own, but what makes the board. */
export function overridden(own: BoardFilter, shown: BoardFilter, fixed: string[] = []): Scope {
  const [mine, its] = [saidOf(shown), saidOf(own)];
  const things = [...new Set([...Object.keys(mine), ...Object.keys(its)])].filter((thing) => !fixed.includes(thing) && !same(mine[thing], its[thing]));
  return Object.fromEntries(things.map((thing) => [thing, mine[thing] ?? []]));
}

/**
 * The member's filters once they changed those of a board: what it now shows otherwise than its own; and of what they had chosen
 * before, what this board could not show (what makes it) and what it shows as chosen, the same as its own as it may be.
 */
export function rescoped(scope: Scope, own: BoardFilter, shown: BoardFilter, fixed: string[] = []): Scope {
  const mine = saidOf(shown);
  const kept = Object.entries(scope).filter(([thing, values]) => fixed.includes(thing) || same(values, mine[thing]));
  return { ...Object.fromEntries(kept), ...overridden(own, shown, fixed) };
}

/** Whether the member has filters of their own. */
export const hasScope = (scope: Scope): boolean => Object.keys(scope).length > 0;
