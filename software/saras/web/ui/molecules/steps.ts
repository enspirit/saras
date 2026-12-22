import { Icon } from '../atoms/icon.ts';
import { cx, h } from '../dom.ts';

/** A step of a path: its name, and where it leads when one may go back to it. */
export type PathMark = string | { label: string; href?: string };

/** A short path and where one is on it; `current` is the index of the step in progress. A step done that has an address is a way back to it. */
export const Steps = (steps: PathMark[], current: number): HTMLOListElement =>
  h('ol', { class: 'steps' }, steps.map((step, i) => {
    const { label, href } = typeof step === 'string' ? { label: step, href: undefined } : step;
    const said = [h('span', { class: 'steps__mark' }, i < current ? Icon('check', { size: 'small' }) : i + 1), h('span', { class: 'steps__label' }, label)];
    return h('li', { class: cx('steps__step', i < current && 'steps__step--done'), 'aria-current': i === current ? 'step' : null },
      href && i < current ? h('a', { class: 'steps__back', href }, said) : said);
  }));
