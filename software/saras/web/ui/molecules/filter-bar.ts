// Filters, on the line of the title of what they filter: one button that says how many things are filtered on and opens what
// can be: a section per thing, under the title of its group, unfolded to give values, what is chosen in each said beside its name,
// and a search over every value at once; on a phone, a sheet over the bottom of the screen. Once something is filtered the button is pressed, and its cross takes every filter away.
import { Badge } from '../atoms/badge.ts';
import { Button, ClearButton } from '../atoms/button.ts';
import { Icon } from '../atoms/icon.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { Joined } from './joined.ts';
import { Menu, MenuAnchor, MenuGroup, MenuItem, opening } from './menu.ts';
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
  /** The title it is shown under, with the sections after it that say the same; none for a section of no group. */
  group?: string;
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
  /** What the cross of the search says. */
  searchClearLabel: string;
  sections: FilterSection[];
  kept: FilterKept;
  /** Under the sections, after a hairline: what is done with what is filtered. */
  foot?: Child;
  /** Among the icons at the end of a head: its glyph and its count alone, as tall as they are. */
  iconOnly?: boolean;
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

/** A section of the menu: its head, then its values while it is unfolded. */
function sectionOf(section: FilterSection, shown: FilterChoice[], open: boolean, kept: FilterKept, redraw: () => void): HTMLElement {
  const flip = (): void => void (kept.unfolded.delete(section.key) || kept.unfolded.add(section.key), redraw());
  const choose = (c: FilterChoice) => () => void ((kept.open = true), c.onToggle());
  return h('div', { class: 'filter-menu__section' }, Head(section, open, flip),
    open && h('div', { class: 'filter-menu__values' }, shown.map((c) => MenuItem({ label: c.label, current: c.chosen, multiple: true, onPick: choose(c) }))));
}

/** The sections, each unfolded while it is or while something is searched, a section the search leaves no value of left out; the title of a group before the first section of it that is left. */
function sectionsOf({ sections, kept }: FilterButtonOptions, redraw: () => void): Child[] {
  const search = kept.search.trim().toLowerCase();
  let group: string | undefined;
  return sections.flatMap((section) => {
    const shown = shownOf(section, search);
    if (!shown.length) return [];
    const title = section.group !== undefined && section.group !== group ? MenuGroup(section.group) : null;
    group = section.group;
    return [title, sectionOf(section, shown, Boolean(search) || kept.unfolded.has(section.key), kept, redraw)];
  });
}

/** The menu: a search over every value, then the sections. Unfolding one, or searching, redraws the sections alone: the search keeps the keyboard. */
function FilterMenu(options: FilterButtonOptions): HTMLElement {
  const sections = h('div', { class: 'filter-menu__sections' });
  const redraw = (): void => sections.replaceChildren(...(sectionsOf(options, redraw).filter(Boolean) as Node[]));
  const search = SearchField({ label: options.searchLabel, clearLabel: options.searchClearLabel, value: options.kept.search, onSearch: (text) => ((options.kept.search = text), redraw()) });
  redraw();
  return Menu([h('div', { class: 'filter-menu__search' }, search), sections], { label: options.label, role: 'dialog', sheet: true, foot: options.foot && h('div', { class: 'filter-menu__foot' }, options.foot) });
}

/** The button of the filters and its menu: pressed, with its count and its cross, once something is filtered. Opened again at once when a value chosen drew the page again. */
export function FilterButton(options: FilterButtonOptions): HTMLElement {
  const { label, count, iconOnly = false, kept } = options;
  const button = Button(label, { variant: 'ghost', size: 'medium', icon: 'funnel', iconOnly, flush: count > 0, title: label, opens: 'dialog', trailing: count ? Badge(String(count)) : undefined });
  const anchor = count ? Joined([button, options.onClear && ClearButton(options.clearLabel, options.onClear, { flush: true })], { pressed: true }) : MenuAnchor(button);
  const again = kept.open;
  kept.open = false;
  return opening(anchor, button, () => FilterMenu(options), 'start', count > 0, again);
}

export interface FilterBarOptions {
  label: string;
  /** Before the filters, what is always there and is not a menu. */
  first?: Child;
  /** The button of the filters. */
  filters?: Child;
}

/** Quick filters, on one line beside the title of what they filter. */
export const FilterBar = ({ label, first, filters }: FilterBarOptions): HTMLDivElement =>
  h('div', { class: 'filter-bar', role: 'toolbar', 'aria-label': label }, first, filters);
