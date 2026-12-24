// What opens under a button: the one menu there is. Its rows are choices, under the name of their group when they have one;
// a row says more of itself after its label, ends with a mark, and, when it is the choice in force and can be taken back,
// is tinted with its colour and ends with the cross that takes it back.
import { Button, ClearButton } from '../atoms/button.ts';
import type { ButtonOptions } from '../atoms/button.ts';
import { Icon } from '../atoms/icon.ts';
import type { IconName } from '../atoms/icon.ts';
import { Label } from '../atoms/label.ts';
import { toneClass } from '../atoms/value-chip.ts';
import type { Tone } from '../atoms/value-chip.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { popover } from '../popover.ts';
import type { PopoverAlign } from '../popover.ts';

/** One of the choices of a menu. */
export interface MenuChoice {
  label: Child;
  /** The glyph shown before the label, when the choice has one. */
  icon?: IconName;
  /** What says more of the choice, quieter, after its label. */
  hint?: string;
  title?: string;
  /** Whether it is the choice in force: ticked, or tinted and ending with its cross when it can be taken back. */
  current?: boolean;
  /** What ends the row instead of the tick of the choice in force: the arrow of a move. */
  mark?: IconName;
  /** The tick in front of the label, its place kept on every row, and what says more of it at the end: for moments, whose times line up on the right. */
  markFirst?: boolean;
  /** One of several that may be chosen together: a box in front, ticked when it is, and pressing it again takes it back. */
  multiple?: boolean;
  /** In strong letters, or quieter than the others. */
  weight?: 'strong' | 'quiet';
  /** The colour of the choice: its row is tinted with it once it is the one in force and can be taken back. */
  tone?: Tone;
  /** Takes the choice back, and what the cross that does it says. */
  onClear?: () => void;
  clearLabel?: string;
  /** Offered on a small screen only: what a head leaves to its menu there, having no room for it. */
  smallScreen?: boolean;
  /** The last of a group: a hairline under it sets it apart from the choices after it. */
  endsGroup?: boolean;
  onPick: () => void;
}

const roleOf = ({ current, onClear, multiple }: MenuChoice): Record<string, unknown> =>
  onClear ? { 'aria-pressed': String(current === true) } : multiple ? { role: 'menuitemcheckbox', 'aria-checked': String(current === true) }
    : current === undefined ? { role: 'menuitem' } : { role: 'menuitemradio', 'aria-checked': String(current) };

const markOf = ({ mark, current, onClear, markFirst }: MenuChoice): Child =>
  (mark || (current && !onClear)) ? h('span', { class: 'menu__mark' }, Icon(mark ?? 'check', { size: 'small' })) : markFirst && h('span', { class: 'menu__mark' });

/** The box in front of a choice of several, ticked when it is chosen. */
const boxOf = (current?: boolean): HTMLSpanElement => h('span', { class: cx('menu__box', current && 'menu__box--ticked') });

/** A choice of a menu: its glyph, its label, what says more of it, its mark, or the box in front of a choice of several; with its cross when it is in force and can be taken back. */
export function MenuItem(choice: MenuChoice): HTMLElement {
  const { label, icon, hint, title, weight, current, tone, onClear, clearLabel = '', onPick, markFirst, multiple, smallScreen, endsGroup } = choice;
  const said = [icon && Icon(icon, { size: 'small' }), Label(label), hint && h('span', { class: 'menu__hint' }, hint)];
  const item = h('button', { class: cx('menu__item', weight && `menu__item--${weight}`, markFirst && 'menu__item--mark-first', smallScreen && 'menu__item--small-screen', endsGroup && 'menu__item--ends-group'), type: 'button', title, ...roleOf(choice), onclick: onPick },
    multiple ? [boxOf(current), said] : markFirst ? [markOf(choice), said] : [said, markOf(choice)]);
  if (!onClear || !current) return item;
  return h('div', { class: cx('menu__row', toneClass(tone)) }, item, ClearButton(clearLabel, onClear, { tiny: true }));
}

/** A field at the foot of a menu, to add one more choice: what is typed is added on Enter, which submits no form the menu opened in. */
export function MenuAdd(label: string, add: (typed: string) => void): HTMLFormElement {
  const input = h('input', { class: 'menu__input', type: 'text', placeholder: label, 'aria-label': label, maxlength: '60' });
  const submit = (event: Event): void => {
    event.preventDefault();
    event.stopPropagation();
    const typed = input.value.trim();
    if (typed) add(typed);
  };
  return h('form', { class: 'menu__add', onsubmit: submit }, Icon('plus', { size: 'small' }), input);
}

/** The name of a group of choices, above them. */
export const MenuGroup = (title: string): HTMLSpanElement => h('span', { class: 'menu__group' }, title);

export interface MenuOptions {
  /** What the menu is, to who cannot see it, when its button does not say it. */
  label?: string;
  /** A menu of things done or chosen, or a dialog whose rows are pressed and stay. */
  role?: 'menu' | 'dialog';
  /** Under the rows, after a hairline: a field to add one more. */
  foot?: Child;
  /** On a phone, a sheet over the bottom of the screen, its whole width, as tall as its rows need: for a menu too long to open under its button. */
  sheet?: boolean;
}

/** The surface of a menu and its rows: choices, the names of their groups, or what a component of its own puts there. */
export const Menu = (rows: Child, { label, role = 'menu', foot, sheet = false }: MenuOptions = {}): HTMLDivElement =>
  h('div', { class: cx('menu', sheet && 'menu--sheet'), role, 'aria-label': label }, h('div', { class: 'menu__rows' }, rows), foot && h('div', { class: 'menu__foot' }, foot));

/** The same surface for what is read and not chosen: a few lines of text. */
export const MenuNote = (lines: Child, label: string): HTMLDivElement => h('div', { class: 'menu menu--note', role: 'dialog', 'aria-label': label }, lines);

/**
 * Ties a button to the menu it opens under itself; the menu is anchored to what holds the button, which is returned. `end`, the menu is flush with the end of the button;
 * `framed`, the menu opens under what holds it, a `Joined`, so that it does not move when the frame comes; `openNow`, the menu opens as soon as the button is on the page.
 */
export function opening<A extends HTMLElement>(anchor: A, button: HTMLButtonElement, make: (close: () => void) => HTMLElement, align: PopoverAlign = 'start', framed = false, openNow = false): A {
  if (!button.hasAttribute('aria-haspopup')) button.setAttribute('aria-haspopup', 'menu');
  button.setAttribute('aria-expanded', 'false');
  const open = popover(anchor, button, make, align, framed ? anchor : button);
  button.addEventListener('click', open);
  if (openNow) requestAnimationFrame(() => void (button.isConnected && open()));
  return anchor;
}

/** What holds a button and the menu it opens, when nothing else does; on a small screen only, when all it offers is offered there only. */
export const MenuAnchor = (button: HTMLButtonElement, smallScreen = false): HTMLSpanElement => h('span', { class: cx('menu-anchor', smallScreen && 'menu-anchor--small-screen') }, button);

export interface GroupedMenuOptions {
  variant?: ButtonOptions['variant'];
  size?: ButtonOptions['size'];
  /** A glyph that is the whole button: its label is then its tooltip and its name, and it has no chevron. */
  icon?: IconName;
  /** The edge of its button the menu is flush with: the start, unless the button ends a line. */
  align?: PopoverAlign;
  /** Shown on a small screen only: every choice it offers is offered there only. */
  smallScreen?: boolean;
  /** The last of a group: a hairline under it sets it apart from the choices after it. */
  endsGroup?: boolean;
}

/** A button that opens a menu of choices in groups, e.g. the values of each attribute; a group with no title has no head. A choice made closes it. */
export function GroupedMenu(label: string, groups: { title: string; choices: MenuChoice[] }[], { variant = 'default', size = 'small', icon, align = 'start', smallScreen }: GroupedMenuOptions = {}): HTMLSpanElement {
  const button = Button(label, { variant, size, icon, iconOnly: icon !== undefined, trailing: !icon && Icon('chevron-down', { size: 'small' }) });
  const closing = (choice: MenuChoice, close: () => void): MenuChoice => ({ ...choice, onPick: () => (close(), choice.onPick()) });
  return opening(MenuAnchor(button, smallScreen), button, (close) => Menu(groups.map((group) => [group.title && MenuGroup(group.title), group.choices.map((choice) => MenuItem(closing(choice, close)))])), align);
}

/** The same options: the menu is flush with the end of its button unless said, as the button is most often the last thing of a head. */
export type ActionsMenuOptions = GroupedMenuOptions;

/**
 * The menu of what is done to the thing it sits on: a column of a kanban, a card, a line. A glyph, three dots unless another is said, whose
 * label is its name and its tooltip; it opens a short list of actions, each with its glyph, and an action taken closes it.
 */
export function ActionsMenu(label: string, choices: MenuChoice[], { variant = 'ghost', size = 'small', icon = 'ellipsis', align = 'end', smallScreen }: ActionsMenuOptions = {}): HTMLSpanElement {
  const button = Button(label, { variant, size, icon, iconOnly: true });
  const rows = (close: () => void): HTMLElement[] => choices.map((choice) => MenuItem({ ...choice, onPick: () => (close(), choice.onPick()) }));
  return opening(MenuAnchor(button, smallScreen), button, (close) => Menu(rows(close), { label }), align);
}
