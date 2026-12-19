// What a board highlights: what changed since a moment, chosen in a menu whose moments say their time on
// the right, then whether what did not change is faded or left out. Once a moment is chosen, the button
// says it, with how many changed since, and its cross takes it away (beside the title of a list, a button at the foot of
// its menu, beside what else is done there); before, it is its glyph alone. Its foot may say what a moment means, and what
// may be done with it. On a phone the menu is a sheet over the bottom of the screen, as tall as it needs.
import { Badge } from '../atoms/badge.ts';
import { Button, ClearButton } from '../atoms/button.ts';
import { Icon } from '../atoms/icon.ts';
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
  moments: { title: string; choices: SinceChoice[] };
  shows: { title: string; choices: SinceChoice[] };
  clearLabel: string;
  onClear: () => void;
  /** Small on a line of small controls; as tall as the title and the buttons beside it otherwise. */
  small?: boolean;
  /** Once a moment is chosen, how many changed since it, said by a badge when there are any; and that in words, its tooltip. */
  changed?: number;
  changedLabel?: string;
  /** Beside the title of a list, where room is short: no chevron, the badge of what changed, when there is one, in the place of the moment, and no cross: a button at the foot of the menu takes the moment away. */
  short?: boolean;
  /** Under the choices, after a hairline: what a moment means, wrapping at the width the choices give, then what may be done with it, on one line with what takes the moment away. */
  note?: string;
  foot?: Child;
}

const rowsOf = ({ title, choices }: SinceControlOptions['moments'], close: () => void): Child =>
  [MenuGroup(title), choices.map((choice): HTMLElement => MenuItem({ ...choice, markFirst: true, onPick: () => (close(), choice.onPick()) } satisfies MenuChoice))];

/** The foot of the menu: what a moment means, then what may be done with it and, beside the title of a list once a moment is chosen, what takes it away. */
function footOf({ note, foot, said, short, clearLabel, onClear }: SinceControlOptions, close: () => void): Child {
  const clearing = said && short && Button(clearLabel, { size: 'small', icon: 'x', onClick: () => (close(), onClear()) });
  const actions = [foot, clearing].filter(Boolean);
  if (!note && !actions.length) return null;
  return h('div', { class: 'since-menu__foot' }, note && h('p', { class: 'since-menu__note' }, note), actions.length > 0 && h('div', { class: 'since-menu__actions' }, actions));
}

export function SinceControl(options: SinceControlOptions): HTMLElement {
  const { label, said, small = false, short = false, changed } = options;
  const size = small ? 'small' : 'medium';
  const badge = said && changed ? Badge(String(changed)) : null;
  const trailing = said ? [badge, !small && !short && Icon('chevron-down', { size: 'small' })].filter(Boolean) : [];
  const title = badge && options.changedLabel ? options.changedLabel : (said && options.saidLong) || label;
  const button = Button(said ?? label, { variant: 'ghost', size, icon: 'history', iconOnly: !said || (short && Boolean(badge)), title, flush: Boolean(said), trailing: trailing.length ? trailing : undefined });
  const menu = (close: () => void): HTMLElement => Menu([rowsOf(options.moments, close), rowsOf(options.shows, close)], { label, foot: footOf(options, close), sheet: true });
  if (!said) return opening(MenuAnchor(button), button, menu);
  const cross = !short && ClearButton(options.clearLabel, options.onClear, { flush: true });
  return opening(Joined([button, cross].filter(Boolean), { small, pressed: true }), button, menu, 'start', true);
}
