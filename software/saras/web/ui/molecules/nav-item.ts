import { Icon } from '../atoms/icon.ts';
import type { IconName } from '../atoms/icon.ts';
import { h } from '../dom.ts';

export interface NavEntry {
  href: string;
  label: string;
  icon?: IconName;
  /** Shown at the end of the entry when not zero. */
  count?: number;
  current?: boolean;
}

/** An entry of the menu that leads to no page: what it does when pressed. */
export interface NavAction {
  label: string;
  /** A shorter word for it, where an entry has the room of a glyph: the bar of a small screen. */
  short?: string;
  icon?: IconName;
  onClick: () => void;
}

/** An entry that does something where the member is, shaped as the entries that lead somewhere are. */
export const NavButton = ({ label, short, icon, onClick }: NavAction): HTMLButtonElement =>
  h('button', { class: 'nav-item nav-item--action', type: 'button', 'aria-label': short ? label : null, onclick: onClick }, icon && Icon(icon), h('span', { class: 'nav-item__label', title: label }, short ?? label));

/** An entry of the menu, on one line: a name too long for it is cut, and read in full on hover. */
export function NavItem({ href, label, icon, count, current }: NavEntry): HTMLAnchorElement {
  return h('a', { class: 'nav-item', href, 'aria-current': current ? 'page' : null }, icon && Icon(icon), h('span', { class: 'nav-item__label', title: label }, label), count ? h('span', { class: 'nav-item__count' }, count) : null);
}
