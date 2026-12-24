// Values given one at a time, one per attribute: only the pairs given are shown, each its attribute and its value, which a click
// changes and its cross takes away. Add a value asks for an attribute, then for its value, in one menu of two steps; a value that
// is missing is typed at the foot of the second, where the attribute takes one more. Not the filters
// of a board (FilterBar): an attribute there takes several values, and says what is shown; here it takes one, which is given.

import { Button, ClearButton } from '../atoms/button.ts';
import { Icon } from '../atoms/icon.ts';
import { Notice } from '../atoms/notice.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { FormLine } from './form.ts';
import { Menu, MenuAdd, MenuAnchor, MenuItem, opening } from './menu.ts';

/** A value that can be given: its key, and its chip, made anew wherever it is shown. */
export interface PairValue {
  key: string;
  chip: () => Child;
}

/** An attribute a value can be given of. */
export interface PairAttribute {
  key: string;
  name: string;
  values: PairValue[];
  /** Makes a value of what is typed, or fails, saying why; none, and no value can be added. */
  add?: (typed: string) => Promise<PairValue>;
}

/** Every word the pairs show. */
export interface PairWords {
  add: string;
  find: string;
  back: string;
  /** What the field that adds a value says. */
  addValue: string;
  remove: (name: string) => string;
}

export interface ValuePairsOptions {
  attributes: PairAttribute[];
  /** The values given to start with, by the key of their attribute. */
  given: Record<string, string | undefined>;
  words: PairWords;
  /** Side by side, wrapping (the default); or one under another, each a line of a form (FormLine) with the lines around it. */
  layout?: 'horizontal' | 'vertical';
}

export interface ValuePairsHandle {
  element: HTMLDivElement;
  /** The values given now, by the key of their attribute, in the order of the attributes. */
  values(): Record<string, string>;
}

type Give = (attribute: string, value: string) => void;

/** The foot of step 2: a value typed is made, and given; what failed is said there, the menu staying open. */
function addingValue(attribute: PairAttribute, words: PairWords, give: Give): Child {
  if (!attribute.add) return null;
  const failed = h('div', { 'aria-live': 'polite' });
  const field = MenuAdd(words.addValue, async (typed) => {
    try {
      const made = await attribute.add!(typed);
      if (!attribute.values.some((value) => value.key === made.key)) attribute.values.push(made);
      give(attribute.key, made.key);
    } catch (e) {
      failed.replaceChildren(Notice('danger', e instanceof Error ? e.message : String(e)));
    }
  });
  return h('div', { class: 'menu__foot' }, field, failed);
}

/** Step 2: the values of one attribute, the one given ticked; `back` goes to step 1, when there is one. */
function valuesStep(rows: HTMLElement, attribute: PairAttribute, given: string | undefined, back: (() => void) | null, words: PairWords, give: Give): void {
  const head = back && h('div', { class: 'value-pairs__head' }, Button(attribute.name, { variant: 'ghost', size: 'small', icon: 'chevron-left', title: words.back, onClick: back }));
  rows.replaceChildren(...[head].filter(Boolean) as Node[], ...attribute.values.map((value) => MenuItem({ label: value.chip(), current: value.key === given, onPick: () => give(attribute.key, value.key) })));
  const foot = addingValue(attribute, words, give);
  if (foot) rows.after(foot as Node);
}

/** Step 1: the attributes given no value yet, found by their name as it is typed. */
function attributesStep(rows: HTMLElement, left: PairAttribute[], words: PairWords, next: (attribute: PairAttribute) => void): void {
  const find = h('input', { class: 'value-pairs__input', type: 'search', placeholder: words.find, 'aria-label': words.find });
  const list = h('div', { class: 'value-pairs__list' });
  rows.nextElementSibling?.remove();
  const shown = (): void => list.replaceChildren(...left.filter((a) => a.name.toLowerCase().includes(find.value.trim().toLowerCase())).map((a) => MenuItem({ label: a.name, mark: 'chevron-right', onPick: () => next(a) })));
  find.addEventListener('input', shown);
  shown();
  rows.replaceChildren(h('label', { class: 'value-pairs__find' }, Icon('search', { size: 'small' }), find), list);
  requestAnimationFrame(() => find.focus());
}

/** The menu of two steps: an attribute, then its value; or the values of `only`, to change the one it has. */
function PairMenu(left: PairAttribute[], only: PairAttribute | null, chosen: Map<string, string>, words: PairWords, give: Give): HTMLDivElement {
  const menu = Menu([], { role: 'dialog', label: words.add });
  const rows = menu.firstElementChild as HTMLElement;
  const first = (): void => attributesStep(rows, left, words, (a) => valuesStep(rows, a, chosen.get(a.key), first, words, give));
  if (only) valuesStep(rows, only, chosen.get(only.key), null, words, give);
  else first();
  return menu;
}

/** One pair: the attribute and its value, which opens its values; then the cross that takes it away. */
function Pair(attribute: PairAttribute, chosen: Map<string, string>, words: PairWords, give: Give, remove: () => void): HTMLSpanElement {
  const value = attribute.values.find((v) => v.key === chosen.get(attribute.key));
  const button = h('button', { class: 'value-pairs__change', type: 'button' }, h('span', { class: 'value-pairs__name' }, attribute.name), value?.chip());
  const anchor = opening(h('span', { class: 'value-pairs__anchor' }, button), button, (close) => PairMenu([], attribute, chosen, words, (a, v) => (close(), give(a, v))));
  return h('span', { class: 'value-pairs__pair', role: 'group', 'aria-label': attribute.name }, anchor, ClearButton(words.remove(attribute.name), remove, { tiny: true }));
}

/** One pair as a line of a form: the attribute names the line, its value is the control, which opens its values, and the line ends with what takes it away. */
function PairLine(attribute: PairAttribute, chosen: Map<string, string>, words: PairWords, give: Give, remove: () => void): HTMLDivElement {
  const value = attribute.values.find((v) => v.key === chosen.get(attribute.key));
  const button = h('button', { class: 'input input--select value-pairs__pick', type: 'button', 'aria-haspopup': 'dialog' }, h('span', { class: 'value-pairs__picked' }, value?.chip()));
  const anchor = opening(h('span', { class: 'value-pairs__anchor' }, button), button, (close) => PairMenu([], attribute, chosen, words, (a, v) => (close(), give(a, v))));
  return FormLine(attribute.name, anchor, { end: Button(words.remove(attribute.name), { variant: 'ghost', icon: 'trash', iconOnly: true, onClick: remove }) });
}

/** Values given one at a time, as pairs one adds to: only those given are there, the other attributes wait in the menu of Add a value. */
export function ValuePairs({ attributes, given, words, layout = 'horizontal' }: ValuePairsOptions): ValuePairsHandle {
  const chosen = new Map(attributes.filter((a) => a.values.some((v) => v.key === given[a.key])).map((a) => [a.key, given[a.key]!]));
  const lines = layout === 'vertical';
  const element = h('div', { class: cx('value-pairs', lines && 'value-pairs--vertical') });
  const change = (make: () => void): void => (make(), render());
  const give: Give = (key, value) => change(() => chosen.set(key, value));
  function render(): void {
    const left = attributes.filter((a) => !chosen.has(a.key) && a.values.length);
    const add = Button(words.add, lines ? { icon: 'plus' } : { variant: 'ghost', size: 'small', icon: 'plus' });
    const adding = opening(MenuAnchor(add), add, (close) => PairMenu(left, null, chosen, words, (a, v) => (close(), give(a, v))));
    const pairs = attributes.filter((a) => chosen.has(a.key)).map((a) => (lines ? PairLine : Pair)(a, chosen, words, give, () => change(() => chosen.delete(a.key))));
    element.replaceChildren(...pairs, ...(left.length ? [adding] : []));
  }
  render();
  return { element, values: () => Object.fromEntries(attributes.filter((a) => chosen.has(a.key)).map((a) => [a.key, chosen.get(a.key)!])) };
}
