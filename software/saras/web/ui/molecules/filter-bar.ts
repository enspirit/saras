import { Button, ClearButton } from '../atoms/button.ts';
import type { Tone } from '../atoms/value-chip.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { Joined } from './joined.ts';
import { Menu, MenuItem, MenuNote, opening } from './menu.ts';
import type { MenuChoice } from './menu.ts';

/** One value a filter can be given: pressed when it has it. Pressing it gives it or takes it back. */
export interface FilterChoice {
  label: Child;
  chosen: boolean;
  /** The colour of the value: the row of one that is chosen is tinted with it. */
  tone?: Tone;
  /** What the cross that takes it back says. */
  removeLabel: string;
  onToggle: () => void;
}

/** One filter that is set, as a button: its name and the values chosen, any of which will do; its menu holds the values to choose from, and the cross after it takes the filter away. */
export interface FilterEntry {
  name: string;
  /** The values chosen, as they are shown. */
  value: Child;
  choices: FilterChoice[];
  /** What its cross says, and what it does: the filter is no longer set. */
  clearLabel: string;
  onClear: () => void;
}

/** A condition that applies, said and not changed: what it is on, how (unless it simply is), and its values. */
export interface FilterSaid {
  name: string;
  verb?: string;
  value: Child;
}

const choiceOf = ({ label, chosen, tone, removeLabel, onToggle }: FilterChoice): MenuChoice => ({ label, current: chosen, tone, clearLabel: removeLabel, onClear: onToggle, onPick: onToggle });

/** One filter: a button, its name then the values chosen, and the cross that takes it away, joined as one control. Its menu holds the values to choose from. */
function Filter({ name, value, choices, clearLabel, onClear }: FilterEntry): HTMLSpanElement {
  const button = Button(name, { variant: 'ghost', flush: true, trailing: value, opens: 'dialog' });
  return opening(Joined([button, ClearButton(clearLabel, onClear, { flush: true })]), button, () => Menu(choices.map(choiceOf).map(MenuItem), { label: name, role: 'dialog' }));
}

export interface FilterBarOptions {
  label: string;
  /** Before the filters, one that is always there and is not a menu: a few choices side by side. */
  first?: Child;
  /** The filters that are set, and no other: the bar is as long as what is filtered, however many things can be filtered on. */
  entries: FilterEntry[];
  /** After them, the way to set another: a menu of what else can be filtered on. */
  add: Child;
  /** At the end, what is done with what is filtered: clearing it all, keeping it. */
  actions?: Child;
}

/** Quick filters, on one line beside the title of what they filter. */
export const FilterBar = ({ label, first, entries, add, actions }: FilterBarOptions): HTMLDivElement =>
  h('div', { class: 'filter-bar', role: 'toolbar', 'aria-label': label }, first, entries.map(Filter), add, h('span', { class: 'filter-bar__actions' }, actions));

const Said = ({ name, verb, value }: FilterSaid): HTMLSpanElement =>
  h('span', { class: 'filter-bar__said' }, h('span', { class: 'filter-bar__name' }, name), verb && h('span', { class: 'filter-bar__verb' }, verb), value);

/**
 * The conditions that apply, as a reminder: on one line whatever their number, those that do not fit fading at its end; pressed, it
 * shows them all, one under the other.
 */
export function FilterSummary({ label, said }: { label: string; said: FilterSaid[] }): HTMLDivElement {
  const line = h('button', { class: 'filter-bar__line', type: 'button', title: label, 'aria-label': label, 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, said.map(Said));
  // A value is one node, and stays on the line: what opens shows copies of them.
  const all = (): Node[] => [...line.children].map((one) => one.cloneNode(true));
  const wrap = opening(h('span', { class: 'filter-bar__summary' }, line), line, () => MenuNote(all(), label));
  return h('div', { class: 'filter-bar filter-bar--said' }, wrap);
}
