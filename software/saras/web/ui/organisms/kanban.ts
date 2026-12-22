import { Badge } from '../atoms/badge.ts';
import { Button } from '../atoms/button.ts';
import { Icon } from '../atoms/icon.ts';
import { Heading } from '../atoms/text.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { played } from '../motion.ts';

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
  /** While what changed is highlighted, how many did: a badge in the place of the count, when not zero. */
  changed?: number;
  /** ThreadCard nodes, raised. */
  cards: Node[];
  /** What the column says when it holds no email. */
  empty: string;
  /** Under the cards: the way to show more of them. */
  more?: Child;
  drop?: KanbanDrop;
  /** At the end of its head: the menu of what is done in this step, where a new email begins. */
  action?: Child;
  /** Of a column the filters of the board leave out: folded at first, it still takes a card dropped on it, and says why it is folded. */
  fold?: KanbanFold;
}

/** How a column left out by the filters folds: whether it is folded, why, the names of the ways to unfold and fold it, and what a member chose. */
export interface KanbanFold {
  folded: boolean;
  why: string;
  unfold: string;
  fold: string;
  onFold?: (folded: boolean) => void;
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

/**
 * A column folded, or unfolded, by a member: folded, it is a narrow strip that names its step and says why, the glyph of the filters at its top,
 * and a click on it unfolds it; unfolded, the end of its head folds it again.
 */
function foldable(column: HTMLElement, title: string, { folded, why, unfold, fold, onFold }: KanbanFold): HTMLElement {
  const set = (on: boolean): void => {
    column.classList.toggle('kanban-column--folded', on);
    strip.setAttribute('aria-expanded', String(!on));
    onFold?.(on);
  };
  const strip = h('button', { class: 'kanban-column__unfold', type: 'button', title: `${unfold} · ${why}`, 'aria-label': `${title}: ${unfold}`, onclick: () => set(false) },
    Icon('funnel', { size: 'small' }), h('span', { class: 'kanban-column__name' }, title), h('span', { class: 'kanban-column__why' }, why));
  column.querySelector('.kanban-column__head')?.append(h('span', { class: 'kanban-column__fold' }, Button(fold, { variant: 'ghost', size: 'small', icon: 'chevron-left', iconOnly: true, onClick: () => set(true) })));
  column.prepend(strip);
  column.classList.toggle('kanban-column--folded', folded);
  strip.setAttribute('aria-expanded', String(!folded));
  return column;
}

/** One step of handling a mail: its name, how many emails stand there, and their cards; folded at first, when the filters leave it out. */
export function KanbanColumn({ title, count, changed, cards, empty, more, drop, action, fold }: KanbanColumnOptions): HTMLElement {
  const end = changed === undefined ? h('span', { class: 'kanban-column__count' }, `(${count})`) : changed > 0 && Badge(String(changed));
  const column = h('section', { class: 'kanban-column', 'aria-label': title },
    h('div', { class: 'kanban-column__head' }, Heading(3, title), end, action && h('span', { class: 'kanban-column__action' }, action)),
    h('div', { class: 'kanban-column__cards' }, cards.length ? cards : h('p', { class: 'kanban-column__empty' }, fold ? fold.why : empty), more),
  );
  if (fold) foldable(column, title, fold);
  return drop ? droppable(column, drop) : column;
}

export interface KanbanViewOptions {
  title: string;
  /** How many emails the board holds. */
  count?: Child;
  /** A short fact about the board, e.g. when mail was last fetched. */
  meta?: string;
  /** Controls beside the title, before the filters: search, list or kanban, fetching, the board's menu. */
  action?: Child;
  /** A search behind a button: the button beside the title, before the actions; the field on a line of its own under the head. */
  search?: { button: Child; field: Child };
  /** Beside the title, before the filters, and on its line whatever room there is, on a small screen only: what the boards highlight, since when, which a wider one shows beside the name of the product. */
  highlight?: Child;
  /** Beside the title, on its line: what filters the cards (a FilterBar). */
  filters?: Child;
  /** KanbanColumn nodes. */
  columns: Node[];
  /** A thread open in a panel over the kanban (a Reading), and how to close it: its cross, a click beside it, or Escape. */
  detail?: Child;
  onClose?: () => void;
  /** What the cross of the panel says. */
  closeLabel?: string;
}

/** The panel over the kanban, with the cross that closes it at its top right, beside a veil that closes it when clicked; Escape closes it too. */
function panelOver(detail: Child, onClose: () => void, closeLabel = ''): HTMLElement[] {
  const cross = h('div', { class: 'kanban__close' }, Button(closeLabel, { variant: 'ghost', icon: 'x', iconOnly: true, onClick: onClose }));
  const panel = h('aside', { class: 'kanban__panel' }, detail, cross);
  const onKey = (event: KeyboardEvent): void => {
    if (!panel.isConnected) return document.removeEventListener('keydown', onKey);
    if (event.key === 'Escape' && !document.querySelector('dialog[open]')) onClose();
  };
  document.addEventListener('keydown', onKey);
  return [h('div', { class: 'kanban__veil', onclick: onClose }), panel];
}

/** The panel over a kanban closes: it slides away with its veil, and the cards are all there again. */
export async function panelClosed(kanban: HTMLElement): Promise<void> {
  const veil = kanban.querySelector(':scope > .kanban__veil');
  const panel = kanban.querySelector(':scope > .kanban__panel');
  await Promise.all([played(veil, 'kanban__veil--closing'), played(panel, 'kanban__panel--closing')]);
  veil?.remove();
  panel?.remove();
}

/** The head of a kanban: its title, then what is done to it, then after a hairline what narrows it; whose filters go under the title when its line cannot hold them, and come back beside it when it can: they are never cut in two. */
function Head({ title, count, meta, action, search, highlight, filters }: KanbanViewOptions): HTMLDivElement {
  const beside = filters ? h('div', { class: 'kanban__filters' }, filters) : null;
  const head = h('div', { class: 'kanban__head' },
    Heading(2, title),
    count != null && count !== '' && h('span', { class: 'kanban__count' }, count),
    highlight && h('span', { class: 'kanban__highlight' }, highlight),
    h('div', { class: 'kanban__action' }, search?.button, action),
    beside,
    meta && h('span', { class: 'kanban__meta' }, meta),
  );
  let width = -1;
  const fitted = (): void => {
    if (!beside || head.clientWidth === width) return;
    width = head.clientWidth;
    head.classList.remove('kanban__head--stacked');
    head.classList.toggle('kanban__head--stacked', beside.scrollWidth > beside.clientWidth);
  };
  if (beside) new ResizeObserver(fitted).observe(head);
  return head;
}

/**
 * Where a phone, which shows one column at a time, stands among them: a dot per column, the one in view filled. A wider screen shows none.
 * A tap on a dot brings its column into view.
 */
function DotsOf(columns: Node[], place: HTMLElement): HTMLDivElement {
  const dots = columns.map((column, index) => h('button', { class: 'kanban__dot', type: 'button', 'aria-label': (column as HTMLElement).getAttribute?.('aria-label') ?? String(index + 1), onclick: () => place.scrollTo({ left: index * place.clientWidth, behavior: 'smooth' }) }));
  const shown = (): void => dots.forEach((dot, index) => dot.setAttribute('aria-current', String(index === Math.round(place.scrollLeft / Math.max(place.clientWidth, 1)))));
  place.addEventListener('scroll', shown, { passive: true });
  shown();
  return h('div', { class: 'kanban__dots' }, dots);
}

/** A board seen as a kanban: its emails as cards, in the columns of the mail process. */
export function KanbanView(options: KanbanViewOptions): HTMLDivElement {
  const { columns, detail, onClose, closeLabel, search } = options;
  const place = h('div', { class: 'kanban__columns' }, columns);
  return h('div', { class: 'kanban' },
    Head(options),
    search && h('div', { class: 'kanban__search' }, search.field),
    DotsOf(columns, place),
    place,
    detail && onClose ? panelOver(detail, onClose, closeLabel) : null,
  );
}
