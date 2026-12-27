import { cx, h } from '../dom.ts';

/** A few codes to copy down, in the type of code: short ones side by side, or `lines`, one under the other, commands say, read in order. */
export const CodeList = (codes: string[], { lines = false }: { lines?: boolean } = {}): HTMLUListElement => h('ul', { class: cx('code-list', lines && 'code-list--lines') }, codes.map((code) => h('li', { class: 'code-list__code' }, code)));
