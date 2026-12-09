import { cx, h } from '../dom.ts';

export type BadgeTone = 'accent' | 'ok' | 'warn' | 'danger' | 'neutral';

/** A short label in a pill. `title` says in full what a label too short to read alone stands for: a number, for instance. */
export function Badge(label: string, tone: BadgeTone = 'accent', title?: string): HTMLSpanElement {
  const badge = h('span', { class: cx('badge', tone !== 'accent' && `badge--${tone}`) }, label);
  if (title) badge.title = title;
  return badge;
}
