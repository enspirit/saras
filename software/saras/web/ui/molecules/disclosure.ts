import { Icon } from '../atoms/icon.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';

/** What one may leave as it is, folded under a line that says what it holds: pressed, the line unfolds it. */
export const Disclosure = (summary: Child, ...children: Child[]): HTMLDetailsElement =>
  h('details', { class: 'disclosure' }, h('summary', { class: 'disclosure__summary' }, Icon('chevron-right', { size: 'small' }), h('span', {}, summary)), h('div', { class: 'disclosure__content' }, children));
