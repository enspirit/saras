import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

/** Controls that are one thing, in one frame as tall as any control: a button and the cross that takes it away. Its parts are flush buttons. `pressed`, it says a choice in force as a segment pressed does. */
export const Joined = (parts: Child, { small = false, pressed = false }: { small?: boolean; pressed?: boolean } = {}): HTMLSpanElement =>
  h('span', { class: cx('joined', small && 'joined--small', pressed && 'joined--pressed') }, parts);
