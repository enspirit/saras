// Filters, on the line of the title of what they filter: a switch maybe, then one button that says how many things are filtered
// on and opens what can be: a section per thing, unfolded to give values, what is chosen in each said beside its name, and a search
// over every value at once. Once something is filtered the button is pressed, and its cross takes every filter away.
import { Badge } from '../atoms/badge.ts';
import { Button, ClearButton } from '../atoms/button.ts';
import { Icon } from '../atoms/icon.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { Joined } from './joined.ts';
import { Menu, MenuAnchor, MenuItem, opening } from './menu.ts';
import { SearchField } from './search-field.ts';

/** One value a thing can be filtered by: ticked when it is chosen; choosing it or taking it back filters again. */
export interface FilterChoice {
  label: Child;
  /** The value in words, as it is searched and said beside the name of what it is a value of. */
  words: string;
  chosen: boolean;
  onToggle: () => void;
}

/** One thing filtered on, as a section of the menu: an attribute, the mailboxes. */
export interface FilterSection {
  key: string;
  name: string;
  choices: FilterChoice[];
}

/** What the menu keeps from one drawing of the page to the next: a value chosen draws the page again, and the menu opens again as it was left. */
export interface FilterKept {
  open: boolean;
  unfolded: Set<string>;
  search: string;
}

export interface FilterButtonOptions {
  label: string;
  /** How many things are filtered on: said on the button, which is pressed once there is one. */
  count: number;
  /** What its cross says, and what it does: nothing is filtered any more, or what was before. No cross without it. */
  clearLabel: string;
  onClear?: () => void;
  searchLabel: string;
  sections: FilterSection[];
  kept: FilterKept;
  /** Under the sections, after a hairline: what is done with what is filtered. */
  foot?: Child;
  /** On a line of small controls: its glyph and its count alone. */
  small?: boolean;
}

const words = (section: FilterSection): string => section.choices.filter((c) => c.chosen).map((c) => c.words).join(', ');

/** The head of a section, which folds and unfolds it: its name, what is chosen in it, and how many. */
function Head(section: FilterSection, open: boolean, flip: () => void): HTMLButtonElement {
  const chosen = section.choices.filter((c) => c.chosen).length;
  return h('button', { class: 'filter-menu__head', type: 'button', 'aria-expanded': String(open), onclick: flip },
    Icon('chevron-right', { size: 'small' }), h('span', { class: 'filter-menu__name' }, section.name),
    h('span', { class: 'filter-menu__said' }, words(section)), chosen ? Badge(String(chosen)) : null);
}

/** The values of a section that the search keeps: all of them when nothing is searched, or when its name is. */
const shownOf = (section: FilterSection, search: string): FilterChoice[] =>
  !search || section.name.toLowerCase().includes(search) ? section.choices : section.choices.filter((c) => c.words.toLowerCase().includes(search));

/** The sections, each unfolded while it is or while something is searched, a section the search leaves no value of left out. */
function sectionsOf({ sections, kept }: FilterButtonOptions, redraw: () => void): Child[] {
  const search = kept.search.trim().toLowerCase();
  return sections.map((section) => {
    const shown = shownOf(section, search);
    if (!shown.length) return null;
    const open = Boolean(search) || kept.unfolded.has(section.key);
    const flip = (): void => void (kept.unfolded.delete(section.key) || kept.unfolded.add(section.key), redraw());
    const choose = (c: FilterChoice) => () => void ((kept.open = true), c.onToggle());
    return h('div', { class: 'filter-menu__section' }, Head(section, open, flip),
      open && h('div', { class: 'filter-menu__values' }, shown.map((c) => MenuItem({ label: c.label, current: c.chosen, multiple: true, onPick: choose(c) }))));
  });
}

/** The menu: a search over every value, then the sections. Unfolding one, or searching, redraws the sections alone: the search keeps the keyboard. */
function FilterMenu(options: FilterButtonOptions): HTMLElement {
  const sections = h('div', { class: 'filter-menu__sections' });
  const redraw = (): void => sections.replaceChildren(...(sectionsOf(options, redraw).filter(Boolean) as Node[]));
  const search = SearchField({ label: options.searchLabel, clearLabel: options.searchLabel, value: options.kept.search, onSearch: (text) => ((options.kept.search = text), redraw()) });
  redraw();
  return Menu([h('div', { class: 'filter-menu__search' }, search), sections], { label: options.label, role: 'dialog', foot: options.foot && h('div', { class: 'filter-menu__foot' }, options.foot) });
}

/** The button of the filters and its menu: pressed, with its count and its cross, once something is filtered. Opened again at once when a value chosen drew the page again. */
export function FilterButton(options: FilterButtonOptions): HTMLElement {
  const { label, count, small = false, kept } = options;
  const size = small ? 'small' : 'medium';
  const button = Button(label, { variant: 'ghost', size, icon: 'funnel', iconOnly: small && !count, flush: count > 0, title: label, opens: 'dialog', trailing: count ? Badge(String(count)) : undefined });
  if (small && count) button.querySelector('.btn__name')?.remove();
  if (small && count) button.setAttribute('aria-label', label);
  const anchor = count ? Joined([button, options.onClear && ClearButton(options.clearLabel, options.onClear, { flush: true })], { small, pressed: true }) : MenuAnchor(button);
  if (kept.open) requestAnimationFrame(() => void (button.isConnected && button.click()));
  kept.open = false;
  return opening(anchor, button, () => FilterMenu(options), 'start', count > 0);
}

export interface FilterBarOptions {
  label: string;
  /** Before the filters, what is always there and is not a menu: who wrote last as a switch, since when. */
  first?: Child;
  /** The button of the filters. */
  filters?: Child;
}

/** Quick filters, on one line beside the title of what they filter. */
export const FilterBar = ({ label, first, filters }: FilterBarOptions): HTMLDivElement =>
  h('div', { class: 'filter-bar', role: 'toolbar', 'aria-label': label }, first, filters);
