import { Icon } from '../atoms/icon.ts';
import type { IconName } from '../atoms/icon.ts';
import { Badge } from '../atoms/badge.ts';
import { toneClass } from '../atoms/value-chip.ts';
import type { Tone } from '../atoms/value-chip.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface NavEntry {
  href: string;
  label: string;
  icon?: IconName;
  /** In the place of the icon: a dot of the colour of a value, for an entry that stands for one. */
  tone?: Tone;
  /** Shown at the end of the entry when not zero. */
  count?: number;
  /** While what changed is highlighted, how many did: a badge in the place of the count, when not zero; nothing otherwise. */
  changed?: number;
  current?: boolean;
  /** Stands for what has no value, not for one: its name is in italics. */
  absent?: boolean;
}

/** What the menu offers that leads to no page: what it does when pressed. */
export interface NavAction {
  label: string;
  icon?: IconName;
  onClick: () => void;
}

/** The end of an entry: how many changed, while that is highlighted, else how many there are. */
const endOf = ({ count, changed }: NavEntry): Child => {
  if (changed !== undefined) return changed ? Badge(String(changed)) : null;
  return count ? h('span', { class: 'nav-item__count' }, count) : null;
};

/** An entry of the menu, on one line: a name too long for it is cut, and read in full on hover; in a closed menu, its icon alone, named on hover. */
export function NavItem(entry: NavEntry): HTMLAnchorElement {
  const { href, label, icon, tone, current, absent } = entry;
  const sign = tone ? h('span', { class: cx('nav-item__dot', toneClass(tone)) }) : icon && Icon(icon);
  return h('a', { class: cx('nav-item', absent && 'nav-item--absent'), href, title: label, 'aria-current': current ? 'page' : null }, sign, h('span', { class: 'nav-item__label' }, label), endOf(entry));
}

export interface NavFolderOptions {
  /** The entry of the folder itself, which leads to a page of its own. */
  entry: NavEntry;
  /** The entries it holds, set in under it while it is open. */
  parts: NavEntry[];
  open: boolean;
  /** Says whether it is now open; the menu is drawn again by who keeps that. */
  onToggle: (open: boolean) => void;
  /** What the button that opens or closes it says, for a reader that does not see it. */
  toggleLabel: string;
}

/**
 * An entry that holds others, as a board holds its sub-boards: on a block of its own, its entries set in under it along a line, so that
 * where it ends and the next entry begins is seen at once. A chevron in the place of its icon, under the pointer and while it is closed, opens or closes it.
 */
export function NavFolder({ entry, parts, open, onToggle, toggleLabel }: NavFolderOptions): HTMLDivElement {
  const toggle = h('button', { class: 'nav-folder__toggle', type: 'button', 'aria-expanded': String(open), 'aria-label': toggleLabel, title: toggleLabel }, Icon(open ? 'chevron-down' : 'chevron-right', { size: 'small' }));
  toggle.addEventListener('click', () => onToggle(!open));
  return h('div', { class: cx('nav-folder', open && 'nav-folder--open') }, h('div', { class: 'nav-folder__head' }, NavItem(entry), toggle), open && h('div', { class: 'nav-folder__parts' }, parts.map(NavItem)));
}
