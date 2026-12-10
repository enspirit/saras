import { Icon } from './icon.ts';
import type { IconName } from './icon.ts';
import { cx, h } from '../dom.ts';

export interface WayMarkOptions {
  /** Written by us: hollow, a ring. Written by them: solid, a disc of ink. */
  ours: boolean;
  /** Not done yet: its ring is dashed. A reply that is leaving. */
  dashed?: boolean;
  /** What it says, where nothing beside it does: it is then an image with that name. */
  label?: string;
}

/** Whose an email is, by its glyph in a disc: solid when they wrote it, hollow when we did. Never a colour (decision 0059). */
export const WayMark = (icon: IconName, { ours, dashed, label }: WayMarkOptions): HTMLSpanElement =>
  h('span', { class: cx('way-mark', ours && 'way-mark--ours', dashed && 'way-mark--dashed'), role: label ? 'img' : null, 'aria-label': label ?? null, title: label ?? null }, Icon(icon, { size: 'small' }));
