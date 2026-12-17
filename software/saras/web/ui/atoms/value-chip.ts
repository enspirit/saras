import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

/** The colours a value can be shown in. */
export type Tone = 'grey' | 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'sky' | 'teal' | 'brown';

const TONES: Record<Tone, string> = { grey: 'tone--grey', red: 'tone--red', orange: 'tone--orange', yellow: 'tone--yellow', green: 'tone--green', blue: 'tone--blue', purple: 'tone--purple', sky: 'tone--sky', teal: 'tone--teal', brown: 'tone--brown' };

/** The class that gives an element, and what it holds, the colour of a value. */
export const toneClass = (tone: Tone = 'grey'): string => TONES[tone];

export interface ValueChipOptions {
  color?: Tone;
  small?: boolean;
  /** Stands for no value: outlined, without colour. */
  empty?: boolean;
  /** Without the dot before the label: for a chip that brings its own sign. */
  plain?: boolean;
  title?: string;
}

/** One value of an attribute, in its colour: said in words, the colour only helps find it. */
export function ValueChip(label: Child, { color = 'grey', small = false, empty = false, plain = false, title }: ValueChipOptions = {}): HTMLSpanElement {
  return h('span', { class: cx('value-chip', toneClass(color), small && 'value-chip--small', empty && 'value-chip--empty', (plain || empty) && 'value-chip--plain'), title }, label);
}

/** Values side by side, as a line gives them: they wrap where the place is narrow. */
/** Words between chips are each a part of their own, which the gap sets apart from the next: two of them never run together. */
const parted = (child: Child): Child => (Array.isArray(child) ? child.map(parted) : typeof child === 'string' || typeof child === 'number' ? h('span', {}, String(child)) : child);
export const ValueChips = (chips: Child): HTMLSpanElement => h('span', { class: 'value-chips' }, parted(chips));
