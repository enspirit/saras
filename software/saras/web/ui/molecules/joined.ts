import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

/** Controls that are one thing, in one frame as tall as any control: a button and the cross that takes it away. Its parts are flush buttons. */
export const Joined = (parts: Child, { small = false }: { small?: boolean } = {}): HTMLSpanElement => h('span', { class: cx('joined', small && 'joined--small') }, parts);
