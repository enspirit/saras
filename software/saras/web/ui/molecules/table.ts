import { Heading, SrOnly } from '../atoms/text.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

/** A cell; stacked, named by its column, and what it holds one block beside that name. */
const dataCell = (cell: Child, column: string, stacked?: boolean): HTMLTableCellElement =>
  (stacked ? h('td', { 'data-label': column }, h('div', {}, cell)) : h('td', {}, cell));

/**
 * The same facts about several things. Each row is its cells in the order of `columns`; with
 * `actions` (the accessible name of that column), one more cell holds the row's controls.
 * Under a `title`, `tools` are what can be done to the whole table, at the end of its line;
 * `foot` is what is said of all its rows, under them. With `widths` (a share of the table, such as
 * `20%`, for each column but the first, which takes what is left), the columns keep those widths
 * whatever they hold: tables given the same widths, one under the other, line up. `stacked`, on a
 * small screen, makes each row a block of its cells, one under the other, each named by its column.
 */
export function Table({ columns, actions, title, tools, foot, widths, stacked }: { columns: string[]; actions?: string; title?: string; tools?: Child; foot?: Child; widths?: string[]; stacked?: boolean }, rows: Child[][]): HTMLDivElement {
  return h('div', { class: 'table-wrap' },
    title && h('div', { class: 'table-wrap__title' }, Heading(3, title), tools && h('div', { class: 'table-wrap__tools' }, tools)),
    h('table', { class: cx('table', widths && 'table--fixed', stacked && 'table--stacked') },
      widths && h('colgroup', {}, h('col', {}), widths.map((width) => h('col', { width })), actions && h('col', { class: 'table__actions-col' })),
      h('thead', {}, h('tr', {}, columns.map((c) => h('th', { scope: 'col' }, c)), actions && h('th', { scope: 'col' }, SrOnly(actions)))),
      h('tbody', {}, rows.map((cells) => h('tr', {}, cells.map((cell, i) => (i === columns.length ? h('td', {}, h('div', { class: 'table__actions' }, cell)) : dataCell(cell, columns[i], stacked)))))),
    ),
    foot && h('div', { class: 'table-wrap__foot' }, foot),
  );
}
