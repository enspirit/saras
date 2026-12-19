import { Avatar } from '../atoms/avatar.ts';
import { Button } from '../atoms/button.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';
import type { NavAction } from '../molecules/nav-item.ts';

export interface NavPageOptions {
  /** Who is signed in, and in which organisation, at the top, with the way out at the end of the line. */
  user: { name: string; organization: string };
  logout: Child;
  /** The button under them: a new email; `quiet`, the way back. */
  compose: NavAction & { quiet?: boolean };
  /** The entries: the boards, or the pages of the configuration. */
  items: Child;
}

/** On a small screen, the menu as a page: what the bar of a large one holds, who is signed in first. */
export function NavPage({ user, logout, compose, items }: NavPageOptions): HTMLDivElement {
  return h('div', { class: 'nav-page' },
    h('div', { class: 'nav-page__head' }, Avatar(user.name, { size: 'small' }), h('div', { class: 'nav-page__who' }, h('span', { class: 'nav-page__name' }, user.name), h('span', { class: 'nav-page__org' }, user.organization)), logout),
    Button(compose.label, { variant: compose.quiet ? 'default' : 'primary', icon: compose.icon, block: true, onClick: compose.onClick }),
    h('div', { class: 'nav-page__items' }, items),
  );
}
