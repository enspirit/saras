// Which emails of the list on screen are ticked, to act on several at once (./email-selection.ts): kept by the view the list is of.

import type { View } from '../../shared/email.ts';

/** What is ticked in the list on screen; `all`: every email of its view, however many, rather than those ticked. */
interface Ticks { key: string; ids: Set<number>; all: boolean; last: number | null }
let ticks: Ticks = { key: '', ids: new Set(), all: false, last: null };

/** The ticks of a list, by its view: kept while an email of it is opened, forgotten for another list or another search. */
export function ticksOf(view: View): Ticks {
  const key = JSON.stringify(view);
  if (ticks.key !== key) ticks = { key, ids: new Set(), all: false, last: null };
  return ticks;
}

export const anyTicked = (view: View): boolean => ticksOf(view).all || ticksOf(view).ids.size > 0;

/** A list as the selection sees it: its view, the ids it shows, how many its view holds (unknown when searched beyond what is shown), and how to show it again. */
export interface Listed {
  view: View;
  ids: number[];
  total: number | null;
  redraw: () => void;
}

/** The ticks of a list as it is now shown: one it no longer shows, filtered out or gone elsewhere, is ticked no more, and nothing is done to it unseen. */
export function ticksShown({ view, ids }: Pick<Listed, 'view' | 'ids'>): Ticks {
  const own = ticksOf(view);
  own.ids = new Set(ids.filter((id) => own.ids.has(id)));
  return own;
}

/** Ticks or unticks one email; with `range`, every email from the last one ticked to it takes the same state. */
export function toggle(listed: Listed, index: number, range: boolean): void {
  const own = ticksOf(listed.view);
  if (own.all) own.ids = new Set(listed.ids);
  own.all = false;
  const on = !own.ids.has(listed.ids[index] ?? 0);
  const from = range && own.last !== null ? Math.min(own.last, index) : index;
  const to = range && own.last !== null ? Math.max(own.last, index) : index;
  for (const id of listed.ids.slice(from, to + 1)) on ? own.ids.add(id) : own.ids.delete(id);
  own.last = index;
  listed.redraw();
}
