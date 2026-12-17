import { Heading, SrOnly } from '../atoms/text.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

/**
 * The same facts about several things. Each row is its cells in the order of `columns`; with
 * `actions` (the accessible name of that column), one more cell holds the row's controls.
 * Under a `title`, `tools` are what can be done to the whole table, at the end of its line;
 * `foot` is what is said of all its rows, under them. With `widths` (a share of the table, such as
 * `20%`, for each column but the first, which takes what is left), the columns keep those widths
 * whatever they hold: tables given the same widths, one under the other, line up.
 */
export function Table({ columns, actions, title, tools, foot, widths }: { columns: string[]; actions?: string; title?: string; tools?: Child; foot?: Child; widths?: string[] }, rows: Child[][]): HTMLDivElement {
  return h('div', { class: 'table-wrap' },
    title && h('div', { class: 'table-wrap__title' }, Heading(3, title), tools && h('div', { class: 'table-wrap__tools' }, tools)),
    h('table', { class: cx('table', widths && 'table--fixed') },
      widths && h('colgroup', {}, h('col', {}), widths.map((width) => h('col', { width })), actions && h('col', { class: 'table__actions-col' })),
      h('thead', {}, h('tr', {}, columns.map((c) => h('th', { scope: 'col' }, c)), actions && h('th', { scope: 'col' }, SrOnly(actions)))),
      h('tbody', {}, rows.map((cells) => h('tr', {}, cells.map((cell, i) => h('td', {}, actions && i === columns.length ? h('div', { class: 'table__actions' }, cell) : cell))))),
    ),
    foot && h('div', { class: 'table-wrap__foot' }, foot),
  );
}
