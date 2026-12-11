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

/** One thing to filter on, as a button: its name and the values chosen, any of which will do; its menu holds the values to choose from. */
export interface FilterEntry {
  name: string;
  /** The values chosen, as they are shown; nothing when none is. */
  value: Child | null;
  choices: FilterChoice[];
  /** Its menu is open as soon as the bar is shown: the bar was drawn again after a value was chosen, and another may follow. */
  open?: boolean;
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

/** One filter as a button, as an attribute of an email is one in its bar: its name, then what is chosen, or a chevron while nothing is. */
function Filter({ name, value, choices, open }: FilterEntry): HTMLSpanElement {
  const button = h('button', { class: cx('attribute-prop__button', !value && 'attribute-prop__button--unset'), type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' },
    h('span', { class: 'attribute-prop__name' }, name), value ?? Icon('chevron-down', { size: 'small' }));
  const wrap = h('span', { class: 'attribute-prop' }, button);
  button.addEventListener('click', popover(wrap, button, () => h('div', { class: 'value-menu', role: 'dialog', 'aria-label': name }, h('div', { class: 'value-menu__choices' }, choices.map(ChoiceRow)))));
  if (open) requestAnimationFrame(() => (button.focus(), button.click()));
  return wrap;
}

/** Quick filters, on one line beside the title of what they filter: each a button with its menu of values; at their end, what is done with what is filtered. */
export const FilterBar = ({ label, entries, actions }: { label: string; entries: FilterEntry[]; actions?: Child }): HTMLDivElement =>
  h('div', { class: 'filter-bar', role: 'toolbar', 'aria-label': label }, entries.map(Filter), h('span', { class: 'filter-bar__actions' }, actions));

/** The conditions that apply, as a reminder: the same line, with nothing to press. */
export const FilterSummary = (label: string, said: FilterSaid[]): HTMLDivElement =>
  h('div', { class: 'filter-bar filter-bar--said', role: 'group', 'aria-label': label },
    said.map(({ name, verb, value }) => h('span', { class: 'filter-bar__said' }, h('span', { class: 'attribute-prop__name' }, name), verb && h('span', { class: 'filter-bar__verb' }, verb), value)));
