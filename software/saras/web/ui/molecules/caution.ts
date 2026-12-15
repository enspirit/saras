import { Icon } from '../atoms/icon.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';

/** Something to settle before going on, shown next to the action it concerns, with what settles it when there is one. */
export const Caution = (text: string, action?: Child): HTMLSpanElement => h('span', { class: 'caution', role: 'status' }, Icon('triangle-alert'), text, action);
