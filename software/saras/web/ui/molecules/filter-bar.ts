import { Icon } from '../atoms/icon.ts';
import { toneClass } from '../atoms/value-chip.ts';
import type { Tone } from '../atoms/value-chip.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { popover } from '../popover.ts';
import { ClearButton } from './attribute-bar.ts';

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

/** One filter, as a button: its name and the values chosen, any of which will do; its menu holds the values to choose from. Set, the cross after it takes it away; not set, it is its name alone, offered. */
export interface FilterEntry {
  name: string;
  /** The values chosen, as they are shown; none when it is not set. */
  value?: Child;
  choices: FilterChoice[];
  /** What its cross says, and what it does: the filter is no longer set. A filter that is not set has no cross. */
  clearLabel: string;
  onClear?: () => void;
}

/** A condition that applies, said and not changed: what it is on, how (unless it simply is), and its values. */
export interface FilterSaid {
  name: string;
  verb?: string;
  value: Child;
}

const ChoiceRow = ({ label, chosen, tone, removeLabel, onToggle }: FilterChoice): HTMLDivElement =>
  h('div', { class: cx('value-menu__row', chosen && 'value-menu__row--chosen', chosen && toneClass(tone)) },
    h('button', { class: 'value-menu__choice', type: 'button', 'aria-pressed': String(chosen), onclick: onToggle }, label),
    chosen && ClearButton(removeLabel, onToggle));

/** One filter: its button, as an attribute of an email is one in its bar, then the cross that takes it away, as one thing. */
function Filter({ name, value, choices, clearLabel, onClear }: FilterEntry): HTMLSpanElement {
  const button = h('button', { class: 'attribute-prop__button', type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, h('span', { class: 'attribute-prop__name' }, name), value ?? Icon('chevron-down', { size: 'small' }));
  const wrap = h('span', { class: cx('attribute-prop filter-bar__filter', !onClear && 'filter-bar__filter--offered') }, button, onClear && ClearButton(clearLabel, onClear));
  button.addEventListener('click', popover(wrap, button, () => h('div', { class: 'value-menu', role: 'dialog', 'aria-label': name }, h('div', { class: 'value-menu__choices' }, choices.map(ChoiceRow)))));
  return wrap;
}

export interface FilterBarOptions {
  label: string;
  /** Before the filters, one that is always there and is not a menu: a few choices side by side. */
  first?: Child;
  /** The filters on the line: those that are set, and those offered there, which are few: the bar stays one line, however many things can be filtered on. */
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
  h('span', { class: 'filter-bar__said' }, h('span', { class: 'attribute-prop__name' }, name), verb && h('span', { class: 'filter-bar__verb' }, verb), value);

/**
 * The conditions that apply, as a reminder: on one line whatever their number, those that do not fit fading at its end; pressed, it
 * shows them all, one under the other.
 */
export function FilterSummary({ label, said }: { label: string; said: FilterSaid[] }): HTMLDivElement {
  const line = h('button', { class: 'filter-bar__line', type: 'button', title: label, 'aria-label': label, 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, said.map(Said));
  // A value is one node, and stays on the line: what opens shows copies of them.
  const all = (): Node[] => [...line.children].map((one) => one.cloneNode(true));
  const wrap = h('span', { class: 'filter-bar__summary' }, line);
  line.addEventListener('click', popover(wrap, line, () => h('div', { class: 'filter-bar__all', role: 'dialog', 'aria-label': label }, all())));
  return h('div', { class: 'filter-bar filter-bar--said' }, wrap);
}
