import { Avatar } from '../atoms/avatar.ts';
import { BrandMark } from '../atoms/brand-mark.ts';
import type { Brand } from '../brand.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { Button } from '../atoms/button.ts';
import { NavButton, NavItem } from '../molecules/nav-item.ts';
import type { NavAction, NavEntry } from '../molecules/nav-item.ts';

export interface AppShellOptions {
  brand: Brand;
  /** What every board highlights, since when: beside the name of the product, where a small screen does not show it. */
  since?: Child;
  /**
   * What begins something new, above everything else: a new email. It leads to no screen of its own. A button above the menu; in the
   * bar of a small screen, an entry among the others, of their height.
   */
  compose: NavAction;
  /** The process, the first entry, and the steps of the workflow under it, as its children: the main entries. `settings` is what sets the process up, beside its entry, for who may. */
  /** `resting` are the steps where a thread no longer waits for anybody, after the others: the bar of a small screen has no room for them, and the page of `more` leads to them. */
  process: { entry: NavEntry; steps: NavEntry[]; resting?: NavEntry[]; settings?: Child };
  /** The member's boards, under their title: their entries (a Sortable, when they can be put in order), with the one that makes a new board. */
  boards: { title: string; items: Child };
  /** Configuration pages: quieter entries, under their title. */
  pages: { title: string; items: NavEntry[] };
  /** On a small screen, the entry that leads to everything that is not a box. */
  more: NavEntry;
  /** Who is signed in, and in which organisation; `choose` leads to where they choose another, when they are a member of several. */
  user: { name: string; organization: string; choose?: string };
  /** The sign-out button. */
  logout: Child;
}

/** The frame of every signed-in screen. */
/** A quieter group of entries, under its title. */
const minorGroup = ({ title, items }: { title: string; items: Child }): HTMLDivElement =>
  h('div', { class: 'shell__group shell__group--minor' }, h('div', { class: 'shell__section' }, title), items);

/** What begins something new, as each screen shows it: the button of the menu, and the entry of the bar. */
const composing = (compose: NavAction): Child => [
  h('div', { class: 'shell__compose' }, Button(compose.label, { variant: 'primary', icon: compose.icon, block: true, onClick: compose.onClick })),
  h('div', { class: 'shell__compose-entry' }, NavButton(compose)),
];

export function AppShell({ brand, since, compose, process, boards, pages, more, user, logout }: AppShellOptions, content: Child): HTMLDivElement {
  return h('div', { class: 'shell' },
    h('nav', { class: 'shell__nav' },
      h('div', { class: 'shell__brand' }, BrandMark(brand), since),
      h('div', { class: 'shell__group' }, composing(compose), h('div', { class: 'shell__process' }, NavItem(process.entry), process.settings), h('div', { class: 'shell__steps' }, process.steps.map(NavItem), h('div', { class: 'shell__resting' }, (process.resting ?? []).map(NavItem))), h('div', { class: 'shell__more' }, NavItem(more))),
      minorGroup(boards),
      minorGroup({ title: pages.title, items: pages.items.map(NavItem) }),
      h('div', { class: 'shell__foot' },
        h('div', { class: 'shell__user' }, Avatar(user.name, { size: 'small' }), h('div', { class: 'shell__who' }, h('span', { class: 'shell__name' }, user.name), user.choose ? h('a', { class: 'shell__org', href: user.choose }, user.organization) : h('span', { class: 'shell__org' }, user.organization)), logout),
      ),
    ),
    h('main', { class: 'shell__main' }, content),
  );
}
