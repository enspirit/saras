import { Heading } from '../atoms/text.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';

/** Where a dragged card may be dropped, and what dropping it does. */
export interface KanbanDrop {
  /** Whether the card being dragged may come here. */
  accepts: () => boolean;
  onDrop: () => void;
}

export interface KanbanColumnOptions {
  title: string;
  /** How many emails stand in this column. */
  count: number;
  /** KanbanCard nodes. */
  cards: Node[];
  /** What the column says when it holds no email. */
  empty: string;
  /** Under the cards: the way to show more of them. */
  more?: Child;
  /** Above the cards: a card dropped here that waits for a choice (a Slot). */
  pending?: Child;
  drop?: KanbanDrop;
}

/** Makes a column a place to drop cards: it shows that it would take the card dragged over it. */
function droppable(column: HTMLElement, drop: KanbanDrop): HTMLElement {
  const over = (on: boolean) => column.classList.toggle('kanban-column--over', on);
  column.addEventListener('dragover', (event) => {
    if (!drop.accepts()) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    over(true);
  });
  column.addEventListener('dragleave', (event) => {
    if (!column.contains(event.relatedTarget as Node | null)) over(false);
  });
  column.addEventListener('drop', (event) => {
    event.preventDefault();
    over(false);
    if (drop.accepts()) drop.onDrop();
  });
  return column;
}

/** One step of handling a mail: its name, how many emails stand there, and their cards. */
export function KanbanColumn({ title, count, cards, empty, more, pending, drop }: KanbanColumnOptions): HTMLElement {
  const column = h('section', { class: 'kanban-column', 'aria-label': title },
    h('div', { class: 'kanban-column__head' }, Heading(3, title), h('span', { class: 'kanban-column__count' }, count)),
    h('div', { class: 'kanban-column__cards' }, pending, cards.length ? cards : h('p', { class: 'kanban-column__empty' }, empty), more),
  );
  return drop ? droppable(column, drop) : column;
}

export interface KanbanViewOptions {
  title: string;
  /** How many emails the board holds. */
  count?: Child;
  /** A short fact about the board, e.g. when mail was last fetched. */
  meta?: string;
  /** Controls at the end of the head: the way back to the list, the board's rules, fetching. */
  action?: Child;
  /** KanbanColumn nodes. */
  columns: Node[];
  /** An email open in a panel over the kanban (a Reading), and how to close it: a click beside it, or Escape. */
  detail?: Child;
  onClose?: () => void;
}

/** The panel over the kanban, beside a veil that closes it when clicked; Escape closes it too. */
function panelOver(detail: Child, onClose: () => void): HTMLElement[] {
  const panel = h('aside', { class: 'kanban__panel' }, detail);
  const onKey = (event: KeyboardEvent): void => {
    if (!panel.isConnected) return document.removeEventListener('keydown', onKey);
    if (event.key === 'Escape' && !document.querySelector('dialog[open]')) onClose();
  };
  document.addEventListener('keydown', onKey);
  return [h('div', { class: 'kanban__veil', onclick: onClose }), panel];
}

/** A board seen as a kanban: its emails as cards, in the columns of the mail process. */
export function KanbanView({ title, count, meta, action, columns, detail, onClose }: KanbanViewOptions): HTMLDivElement {
  return h('div', { class: 'kanban' },
    h('div', { class: 'kanban__head' },
      Heading(2, title),
      count != null && count !== '' && h('span', { class: 'kanban__count' }, count),
      meta && h('span', { class: 'kanban__meta' }, meta),
      h('div', { class: 'kanban__action' }, action),
    ),
    h('div', { class: 'kanban__columns' }, columns),
    detail && onClose ? panelOver(detail, onClose) : null,
  );
}
