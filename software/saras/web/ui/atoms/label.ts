import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

/**
 * The words of a control or of a chip, beside a glyph or alone: their box is their capitals, from their top to the line they stand on,
 * so that what centres the box centres the letters, whatever the font says of its own height (.label, in text.css).
 */
export const Label = (text: Child, name?: string): HTMLSpanElement => h('span', { class: cx('label', name) }, text);
