import { Button, ClearButton } from '../atoms/button.ts';
import { ValueChip } from '../atoms/value-chip.ts';
import type { Tone } from '../atoms/value-chip.ts';
import { h } from '../dom.ts';
import { popover } from '../popover.ts';
import { FormLine } from './form.ts';
import { Menu, MenuGroup, MenuItem } from './menu.ts';

/** One value that can be picked: what it is called, and its colour when it has one. */
export interface PickOption {
  key: string;
  label: string;
  color?: Tone;
  /** The title it is offered under, where the values are of several sorts. */
  group?: string;
}

export interface ValuePickerHandle {
  element: HTMLSpanElement;
  /** The keys picked, in the order of the options. */
  values(): string[];
}

export interface ValuePickerOptions {
  options: PickOption[];
  picked: string[];
  /** The button that offers one more value, and the accessible name of the one that takes a value away. */
  addLabel: string;
  /** What that button says while none is picked, where none means any: "Any step". The same as ever, when not said. */
  noneLabel?: string;
  removeLabel: (label: string) => string;
  onChange?: () => void;
}

/** The values not picked yet, to pick one more from, each sort under its title where they say one. */
function PickMenu(left: PickOption[], pick: (key: string) => void): HTMLDivElement {
  const item = (option: PickOption): HTMLElement => MenuItem({ label: ValueChip(option.label, { color: option.color, plain: !option.color }), onPick: () => pick(option.key) });
  const groups = [...new Set(left.map((option) => option.group))];
  return Menu(groups.map((group) => [group !== undefined && MenuGroup(group), left.filter((option) => option.group === group).map(item)]));
}

/** A few values picked among those there are: each a chip that can be taken away, and a way to add one more. */
export function ValuePicker({ options, picked, addLabel, noneLabel = addLabel, removeLabel, onChange }: ValuePickerOptions): ValuePickerHandle {
  const chosen = new Set(picked.filter((key) => options.some((o) => o.key === key)));
  const element = h('span', { class: 'value-picker' });
  const change = (make: () => void) => (): void => (make(), render(), onChange?.());
  const chip = (o: PickOption): HTMLSpanElement => ValueChip([o.label,
    ClearButton(removeLabel(o.label), change(() => chosen.delete(o.key)), { tiny: true }),
  ], { color: o.color, plain: !o.color });
  function render(): void {
    const left = options.filter((o) => !chosen.has(o.key));
    const add = Button(chosen.size ? addLabel : noneLabel, { variant: 'ghost', size: 'small', icon: 'plus', opens: 'menu' });
    const anchor = h('span', { class: 'value-picker__anchor' }, add);
    add.addEventListener('click', popover(anchor, add, () => PickMenu(left, (key) => change(() => chosen.add(key))())));
    element.replaceChildren(...options.filter((o) => chosen.has(o.key)).map(chip), ...(left.length ? [anchor] : []));
  }
  render();
  return { element, values: () => options.filter((o) => chosen.has(o.key)).map((o) => o.key) };
}

/** Something a condition can be put on: its name, the word that links it to its value, and the control that holds the value. */
export interface Condition {
  key: string;
  name: string;
  /** The linking word, or the control that chooses it when the condition can be said both ways: "is", "is not". */
  verb: string | HTMLElement;
  control: HTMLElement;
  /** The group it is offered under, when one adds a condition. */
  group: string;
  /** Whether it is always there, and cannot be taken away: what the thing it is a condition of is named after. */
  fixed?: boolean;
  /** The conditions it cannot be there with, by their keys: while one of them is there it is not offered, nor they while it is. */
  without?: string[];
}

export interface ConditionListHandle {
  element: HTMLDivElement;
  /** The keys of the conditions that are there. */
  present(): string[];
}

export interface ConditionListOptions {
  conditions: Condition[];
  present: string[];
  /** The button that adds a condition, the name of the one that removes one, and what is said when there is none. */
  addLabel: string;
  removeLabel: (name: string) => string;
  emptyText: string;
  onChange?: () => void;
}

/** One condition, a line of the form: what it is on, the linking word and its value, and the way to remove it. */
const Row = ({ name, verb, control, fixed }: Condition, removeLabel: string, remove: () => void): HTMLDivElement =>
  FormLine(name, [verb && (typeof verb === 'string' ? h('span', { class: 'condition__verb' }, verb) : verb), h('span', { class: 'condition__value' }, control)],
    { end: fixed ? null : Button(removeLabel, { variant: 'ghost', icon: 'trash', iconOnly: true, onClick: remove }) });

/** What a condition can still be put on, under the group of each. */
function AddMenu(absent: Condition[], add: (key: string) => void): HTMLDivElement {
  const groups = [...new Set(absent.map((c) => c.group))];
  return Menu(groups.map((group) => [MenuGroup(group), absent.filter((c) => c.group === group).map((c) => MenuItem({ label: c.name, onPick: () => add(c.key) }))]));
}

/** Whether a condition cannot be added: one that is there excludes it, or it excludes one that is there. */
const clashes = (one: Condition, all: Condition[], there: Set<string>): boolean =>
  all.some((other) => there.has(other.key) && (other.without?.includes(one.key) || one.without?.includes(other.key)));

/** Conditions that must all hold, as lines one adds to: only those given are there, the others are offered. Nothing is written between two, since all of them hold. */
export function ConditionList({ conditions, present, addLabel, removeLabel, emptyText, onChange }: ConditionListOptions): ConditionListHandle {
  const there = new Set([...present, ...conditions.filter((c) => c.fixed).map((c) => c.key)]);
  const element = h('div', { class: 'condition-list' });
  const change = (make: () => void): void => (make(), render(), onChange?.());
  function render(): void {
    const rows = conditions.filter((c) => there.has(c.key)).map((c) => Row(c, removeLabel(c.name), () => change(() => there.delete(c.key))));
    const absent = conditions.filter((c) => !there.has(c.key) && !clashes(c, conditions, there));
    const add = Button(addLabel, { icon: 'plus' });
    const anchor = h('span', { class: 'condition-list__add' }, add);
    add.setAttribute('aria-haspopup', 'menu');
    add.addEventListener('click', popover(anchor, add, () => AddMenu(absent, (key) => change(() => there.add(key)))));
    element.replaceChildren(...(rows.length ? rows : [h('p', { class: 'condition-list__empty' }, emptyText)]), ...(absent.length ? [anchor] : []));
  }
  render();
  return { element, present: () => conditions.filter((c) => there.has(c.key)).map((c) => c.key) };
}
