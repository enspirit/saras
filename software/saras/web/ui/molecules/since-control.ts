// What a board highlights: what is unread, or what changed since a moment, chosen in a menu whose moments say their time on
// the right, then whether what did not change is faded or left out. Once a moment is chosen, the button
// says it, with how many changed since, and its cross takes it away (beside the title of a list, the last row of its
// menu); before, it is its glyph alone. Its foot may say what a moment
// means, and what may be done with it.
import { Badge } from '../atoms/badge.ts';
import { Button, ClearButton } from '../atoms/button.ts';
import { Icon } from '../atoms/icon.ts';
import type { IconName } from '../atoms/icon.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { Joined } from './joined.ts';
import { Menu, MenuAnchor, MenuGroup, MenuItem, opening } from './menu.ts';
import type { MenuChoice } from './menu.ts';

/** One choice of the menu: a moment, with its time; or what is shown. */
export interface SinceChoice {
  label: string;
  hint?: string;
  current: boolean;
  onPick: () => void;
}

export interface SinceControlOptions {
  /** What the control is: its tooltip, and its name before a moment is chosen. */
  label: string;
  /** The moment chosen, as the button says it; none before one is. */
  said: string | null;
  /** The moment chosen in words, its tooltip when no badge says how many changed. */
  saidLong?: string | null;
  /** Its glyph: the clock of a moment, unless what is highlighted is said by another (an envelope for what is unread). */
  icon?: IconName;
  moments: { title: string; choices: SinceChoice[] };
  shows: { title: string; choices: SinceChoice[] };
  clearLabel: string;
  onClear: () => void;
  /** Small on a line of small controls; as tall as the title and the buttons beside it otherwise. */
  small?: boolean;
  /** Once a moment is chosen, how many changed since it, said by a badge when there are any; and that in words, its tooltip. */
  changed?: number;
  changedLabel?: string;
  /** Beside the title of a list, where room is short: no chevron, the badge of what changed, when there is one, in the place of the moment, and no cross: the menu ends with what it did. */
  short?: boolean;
  /** Under the choices, after a hairline: what a moment means, wrapping at the width the choices give, then what may be done with it. */
  note?: string;
  foot?: Child;
}

const rowsOf = ({ title, choices }: SinceControlOptions['moments'], close: () => void): Child =>
  [MenuGroup(title), choices.map((choice): HTMLElement => MenuItem({ ...choice, markFirst: true, onPick: () => (close(), choice.onPick()) } satisfies MenuChoice))];

export function SinceControl(options: SinceControlOptions): HTMLElement {
  const { label, said, small = false, short = false, changed } = options;
  const size = small ? 'small' : 'medium';
  const badge = said && changed ? Badge(String(changed)) : null;
  const trailing = said ? [badge, !small && !short && Icon('chevron-down', { size: 'small' })].filter(Boolean) : [];
  const title = badge && options.changedLabel ? options.changedLabel : (said && options.saidLong) || label;
  const button = Button(said ?? label, { variant: 'ghost', size, icon: options.icon ?? 'history', iconOnly: !said || (short && Boolean(badge)), title, flush: Boolean(said), trailing: trailing.length ? trailing : undefined });
  const foot = (options.note || options.foot) && h('div', { class: 'since-menu__foot' }, options.note && h('p', { class: 'since-menu__note' }, options.note), options.foot);
  const clearing = (close: () => void): Child => said && short && MenuItem({ label: options.clearLabel, icon: 'x', onPick: () => (close(), options.onClear()) });
  const menu = (close: () => void): HTMLElement => Menu([rowsOf(options.moments, close), rowsOf(options.shows, close), clearing(close)], { label, foot });
  if (!said) return opening(MenuAnchor(button), button, menu);
  const cross = !short && ClearButton(options.clearLabel, options.onClear, { flush: true });
  return opening(Joined([button, cross].filter(Boolean), { small, pressed: true }), button, menu, 'start', true);
}
