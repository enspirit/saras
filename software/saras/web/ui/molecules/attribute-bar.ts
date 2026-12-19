import { Button } from '../atoms/button.ts';
import type { Tone } from '../atoms/value-chip.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { Menu, MenuAdd, MenuItem, opening } from './menu.ts';
import type { MenuChoice } from './menu.ts';

export interface AttributeChoice {
  key: string;
  label: Child;
  chosen: boolean;
  /** The colour of the value: the row of the one it has is tinted with it. */
  tone?: Tone;
}

/** One attribute of what is being read: the value it has, and the values to choose from. */
export interface AttributeEntry {
  name: string;
  /** The value it has, as it is shown; nothing when it has none. */
  value: Child | null;
  /** What the cross that clears the value says, to a screen reader and as a tooltip. */
  clearLabel: string;
  choices: AttributeChoice[];
  /** A value's key, or '' to clear it. */
  onPick: (key: string) => void;
  /** Clears the value: the menu stays open, to choose another. */
  onClear: () => void;
  /** Its menu is open as soon as the bar is shown: the bar was drawn again after a value was cleared. */
  open?: boolean;
  /** A value typed at the end of the menu, when one may be added. */
  onAdd?: (label: string) => void;
  /** The placeholder of that field. */
  addLabel: string;
}

/** One value to choose: the one it has is tinted with its colour, and ends with a cross that clears it, the menu staying open. */
const choiceOf = (choice: AttributeChoice, { clearLabel, onPick, onClear }: AttributeEntry, close: () => void): MenuChoice =>
  ({ label: choice.label, current: choice.chosen, tone: choice.tone, clearLabel, onClear, onPick: () => (close(), onPick(choice.key)) });

/** The values to choose from, and a field to add one when it may be. */
const ValueMenu = (entry: AttributeEntry, close: () => void): HTMLDivElement =>
  Menu(entry.choices.map((choice) => MenuItem(choiceOf(choice, entry, close))), { label: entry.name, role: 'dialog', foot: entry.onAdd && MenuAdd(entry.addLabel, (typed) => (close(), entry.onAdd?.(typed))) });

/** One attribute as a button of the bar: its name and its value, or a plus while it has none. */
function AttributeProp(entry: AttributeEntry): HTMLSpanElement {
  const { name, value } = entry;
  const button = Button(name, { variant: 'ghost', size: 'small', icon: value ? undefined : 'plus', trailing: value, opens: 'dialog' });
  const wrap = opening(h('span', { class: 'attribute-prop' }, button), button, (close) => ValueMenu(entry, close));
  // Drawn again with its menu open: the focus the old bar had is put back on the button first.
  if (entry.open) requestAnimationFrame(() => (button.focus(), button.click()));
  return wrap;
}

/** How the attributes without a value fold behind one button, and come back. */
export interface AttributeFold {
  /** They are all shown, in their order, and the button folds them again. */
  unfolded: boolean;
  /** The button that shows them, saying how many there are; the one that folds them. */
  moreLabel: (hidden: number) => string;
  fewerLabel: string;
  toggle: () => void;
  /** Folded only when that many would be hidden, at least: four unless said, as fewer take no more room than the button would; one on a small screen, short of room. */
  from?: number;
}

/** What the bar shows: every attribute; folded, those with a value (or whose menu opens), then the button that shows the others. */
function shownOf(entries: AttributeEntry[], fold: AttributeFold | undefined): Child[] {
  const hidden = entries.filter((entry) => entry.value === null && !entry.open);
  if (!fold || hidden.length < (fold.from ?? 4)) return entries.map(AttributeProp);
  const toggle = (label: string, icon?: 'plus'): HTMLSpanElement =>
    h('span', { class: 'attribute-prop' }, Button(label, { variant: 'ghost', size: 'small', icon, onClick: fold.toggle }));
  if (fold.unfolded) return [...entries.map(AttributeProp), toggle(fold.fewerLabel)];
  return [...entries.filter((entry) => !hidden.includes(entry)).map(AttributeProp), toggle(fold.moreLabel(hidden.length), 'plus')];
}

/**
 * The attributes of what is being read, as a tool bar under its header, a hairline between two of them: none starts a line when the
 * bar wraps. With a `fold`, many attributes without a value wait behind one button, and those that have one come first. An `aside`
 * ends the bar, on its right: what is said of them, quietly.
 */
export const AttributeBar = (entries: AttributeEntry[], label: string, fold?: AttributeFold, aside?: Child): HTMLDivElement =>
  h('div', { class: 'attribute-bar', role: 'toolbar', 'aria-label': label }, h('div', { class: 'attribute-bar__props' }, shownOf(entries, fold)),
    aside && h('div', { class: 'attribute-bar__aside' }, aside));

/** A few values side by side. */
export const ValueList = (...values: Child[]): HTMLSpanElement => h('span', { class: 'value-list' }, values);
