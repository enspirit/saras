// What a board highlights: what changed since a moment, chosen in a menu whose moments say their time on
// the right, then whether what did not change is faded or left out. Once a moment is chosen, the button
// says it and the foot of the menu takes it away, as its cross does beside it where the line has room
// (not on a list's, too narrow for it, where the button says the time alone); before, it is its glyph alone.
import { Button, ClearButton } from '../atoms/button.ts';
import { Icon } from '../atoms/icon.ts';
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
  moments: { title: string; choices: SinceChoice[] };
  shows: { title: string; choices: SinceChoice[] };
  clearLabel: string;
  onClear: () => void;
  /** Small on a line of small controls, a list's; as tall as the filters beside it otherwise. */
  small?: boolean;
}

const rowsOf = ({ title, choices }: SinceControlOptions['moments'], close: () => void): Child =>
  [MenuGroup(title), choices.map((choice): HTMLElement => MenuItem({ ...choice, markFirst: true, onPick: () => (close(), choice.onPick()) } satisfies MenuChoice))];

const clearRow = ({ clearLabel, onClear }: SinceControlOptions, close: () => void): HTMLElement =>
  MenuItem({ label: clearLabel, icon: 'x', onPick: () => (close(), onClear()) });

export function SinceControl(options: SinceControlOptions): HTMLElement {
  const { label, said, small = false } = options;
  const size = small ? 'small' : 'medium';
  const joined = Boolean(said) && !small;
  const button = Button(said ?? label, { variant: 'ghost', size, icon: said && small ? undefined : 'history', iconOnly: !said, title: label, flush: joined, trailing: joined ? Icon('chevron-down', { size: 'small' }) : undefined });
  const menu = (close: () => void): HTMLElement => Menu([rowsOf(options.moments, close), rowsOf(options.shows, close)], { label, foot: said && clearRow(options, close) });
  if (!joined) return opening(MenuAnchor(button), button, menu);
  return opening(Joined([button, ClearButton(options.clearLabel, options.onClear, { flush: true })], { small }), button, menu);
}
