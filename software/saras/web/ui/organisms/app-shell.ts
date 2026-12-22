import { Avatar } from '../atoms/avatar.ts';
import { FittingBrandMark } from '../atoms/brand-mark.ts';
import type { Brand } from '../brand.ts';
import { cx, h } from '../dom.ts';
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
  /**
   * Whether the menu is closed, on a wide screen: a rail of the icons of its entries, each named on hover, so that the page has the room.
   * The button at the end of the line of the name of the product, after since when, closes it, and opens it again, in place: `onToggle` is told, to keep it. A small screen has its bar instead.
   */
  fold: { closed: boolean; labels: { close: string; open: string }; onToggle: (closed: boolean) => void };
  /** A tip for who just arrived, above who is signed in: the foot of the menu of a wide screen. */
  tip?: Child;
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

/** The button that closes the menu, or opens it again: the frame changes in place, and says so. */
function foldToggle({ closed, labels, onToggle }: AppShellOptions['fold']): HTMLButtonElement {
  const button = Button(labels.close, { variant: 'ghost', size: 'small', iconOnly: true });
  const show = (now: boolean): void => {
    const label = now ? labels.open : labels.close;
    button.replaceChildren(Icon(now ? 'panel-left-open' : 'panel-left-close', { size: 'small' }));
    button.title = label;
    button.setAttribute('aria-label', label);
    button.closest('.shell')?.classList.toggle('shell--closed', now);
  };
  let now = closed;
  show(now);
  button.addEventListener('click', () => { now = !now; show(now); onToggle(now); });
  return button;
}

/**
 * The head of the menu: the name of the product, what every board highlights, and the button that closes the menu, at the end of the line; in the rail, the one thing left on it, which opens the menu again.
 * The name of the product takes the room what every board highlights leaves it: whole, else short, else the glyph of the brand.
 */
function brandLine(brand: Brand, since: Child, fold: AppShellOptions['fold']): HTMLDivElement {
  const { mark, fit } = FittingBrandMark(brand);
  const line = h('div', { class: 'shell__brand' }, mark, h('span', { class: 'shell__since' }, since), h('span', { class: 'shell__fold' }, foldToggle(fold)));
  new ResizeObserver(fit).observe(line);
  void document.fonts.ready.then(fit);
  return line;
}

export function AppShell({ brand, since, compose, process, boards, more, user, fold, tip, notice }: AppShellOptions, content: Child): HTMLDivElement {
  return h('div', { class: cx('shell', fold.closed && 'shell--closed') },
    h('nav', { class: 'shell__nav' },
      brandLine(brand, since, fold),
      h('div', { class: 'shell__group' }, h('div', { class: 'shell__compose' }, Button(compose.label, { variant: compose.quiet ? 'default' : 'primary', icon: compose.icon, block: true, title: compose.label, onClick: compose.onClick })), h('div', { class: 'shell__process' }, NavItem(process.entry)), h('div', { class: 'shell__steps' }, process.steps.map(NavItem), h('div', { class: 'shell__resting' }, (process.resting ?? []).map(NavItem))), h('div', { class: 'shell__more' }, NavItem(more))),
      boardsGroup(boards),
      h('div', { class: 'shell__foot' },
        tip,
        userMenu(user),
      ),
    ),
    h('main', { class: 'shell__main' }, content, notice),
  );
}
