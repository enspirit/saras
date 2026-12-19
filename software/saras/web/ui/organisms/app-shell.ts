import { Avatar } from '../atoms/avatar.ts';
import { BrandMark } from '../atoms/brand-mark.ts';
import type { Brand } from '../brand.ts';
import { h } from '../dom.ts';
import { Icon } from '../atoms/icon.ts';
import type { Child } from '../dom.ts';
import { Button } from '../atoms/button.ts';
import { NavItem } from '../molecules/nav-item.ts';
import { Menu, MenuAnchor, MenuItem, opening } from '../molecules/menu.ts';
import type { MenuChoice } from '../molecules/menu.ts';
import type { NavAction, NavEntry } from '../molecules/nav-item.ts';

export interface AppShellOptions {
  brand: Brand;
  /** What every board highlights, since when: beside the name of the product, where a small screen does not show it. */
  since?: Child;
  /** What begins something new, above everything else: a new email. It leads to no screen of its own. A button above the menu; on a small screen, the page of `more` offers it. `quiet`, it is no new email but the way back to the boards, from the configuration. */
  compose: NavAction & { quiet?: boolean };
  /** The process, the first entry, and the steps of the workflow under it, as its children: the bar of a small screen. A large one shows them among the boards, as the first. */
  /** `resting` are the steps where a thread no longer waits for anybody, after the others: the bar of a small screen has no room for them, and the page of `more` leads to every step. */
  process: { entry: NavEntry; steps: NavEntry[]; resting?: NavEntry[] };
  /** The boards, All conversations first: their entries (a Sortable, when they can be put in order), with the one that makes a new board. No title: they are the menu. On a page of the configuration, its pages instead, after the way back to the boards. */
  boards: { items: Child };

  /** On a small screen, the entry that leads to everything that is not a box. */
  more: NavEntry;
  /**
   * Who is signed in, and in which organisation: pressed, the menu of the configuration, choosing another organisation, and signing out.
   */
  user: { name: string; organization: string; label: string; choices: MenuChoice[]; current?: boolean };
  /** The notice of the page, at the foot of what it shows: above the bar, on a small screen. */
  notice?: Child;
}

/** The frame of every signed-in screen. */
/** A quieter group of entries, under its title. */
const boardsGroup = ({ items }: { items: Child }): HTMLDivElement => h('div', { class: 'shell__group shell__group--minor shell__group--boards' }, items);

/** Who is signed in, a button that opens the menu of what is theirs to set, above its button: the foot of the bar. */
function userMenu({ name, organization, label, choices, current }: AppShellOptions['user']): HTMLSpanElement {
  const button = h('button', { class: 'shell__user', type: 'button', 'aria-label': label, title: label, 'aria-current': current ? 'page' : null },
    Avatar(name, { size: 'small' }), h('span', { class: 'shell__who' }, h('span', { class: 'shell__name' }, name), h('span', { class: 'shell__org' }, organization)), Icon('ellipsis', { size: 'small' }));
  const rows = (close: () => void): HTMLElement[] => choices.map((choice) => MenuItem({ ...choice, onPick: () => (close(), choice.onPick()) }));
  return opening(MenuAnchor(button), button, (close) => Menu(rows(close), { label }));
}

export function AppShell({ brand, since, compose, process, boards, more, user, notice }: AppShellOptions, content: Child): HTMLDivElement {
  return h('div', { class: 'shell' },
    h('nav', { class: 'shell__nav' },
      h('div', { class: 'shell__brand' }, BrandMark(brand), since),
      h('div', { class: 'shell__group' }, h('div', { class: 'shell__compose' }, Button(compose.label, { variant: compose.quiet ? 'default' : 'primary', icon: compose.icon, block: true, onClick: compose.onClick })), h('div', { class: 'shell__process' }, NavItem(process.entry)), h('div', { class: 'shell__steps' }, process.steps.map(NavItem), h('div', { class: 'shell__resting' }, (process.resting ?? []).map(NavItem))), h('div', { class: 'shell__more' }, NavItem(more))),
      boardsGroup(boards),
      h('div', { class: 'shell__foot' },
        userMenu(user),
      ),
    ),
    h('main', { class: 'shell__main' }, content, notice),
  );
}
