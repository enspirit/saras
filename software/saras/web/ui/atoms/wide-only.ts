import { h } from '../dom.ts';
import type { Child } from '../dom.ts';

/** What a head shows on a wide screen only: a small screen has no room for it there, and offers it in a menu instead. */
export const WideOnly = (child: Child): HTMLSpanElement => h('span', { class: 'wide-only' }, child);
