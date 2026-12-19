import { Icon } from './icon.ts';
import type { IconName } from './icon.ts';
import { toneClass } from './value-chip.ts';
import type { Tone } from './value-chip.ts';
import { cx, h } from '../dom.ts';

/** The tones a person is given: every one but grey, which a value with no colour wears. */
const TONES: Tone[] = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'sky', 'teal', 'brown'];

/** The tone of a person, the same wherever they are shown and whatever the case of their name: a mail app tells correspondents apart so. */
export function toneOf(name: string): Tone {
  let sum = 0;
  for (const char of name.trim().toLowerCase()) sum = (sum * 31 + char.charCodeAt(0)) >>> 0;
  return TONES[sum % TONES.length]!;
}

export interface AvatarOptions {
  size?: 'small' | 'medium';
  icon?: IconName;
  /** In the tone of the person, rather than the accent: where several people are shown one under the other. */
  toned?: boolean;
}

/** A person, as the initials of their name (or of the start of their address). */
export function Avatar(name: string, { size = 'medium', icon, toned = false }: AvatarOptions = {}): HTMLSpanElement {
  const words = name.split('@')[0]?.split(/[\s._-]+/).filter(Boolean) ?? [];
  const initials = words.slice(0, 2).map((word) => word[0]).join('').toUpperCase();
  // With an icon it stands for something other than one person, e.g. a mailbox shared by a team.
  const look = cx('avatar', size === 'small' && 'avatar--small', icon && 'avatar--neutral', toned && !icon && `avatar--toned ${toneClass(toneOf(name))}`);
  return h('span', { class: look, 'aria-hidden': 'true' }, icon ? Icon(icon) : h('span', { class: 'avatar__initials' }, initials));
}
