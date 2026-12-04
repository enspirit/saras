import { h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface KanbanCardEntry {
  from: string;
  /** How long ago it arrived, or when, short. */
  date: string;
  subject: string;
  snippet: string;
  /** Chips under the text: the email's values, a draft. */
  tags?: Child[];
  onClick?: () => void;
  /** When the card can be dragged to another column: told when the drag starts and ends. */
  drag?: { onStart: (card: HTMLElement) => void; onEnd: () => void };
}

/** An email on a board shown as a kanban: who and when, what about, how it starts, what to know. */
export function KanbanCard({ from, date, subject, snippet, tags = [], onClick, drag }: KanbanCardEntry): HTMLButtonElement {
  const shown = tags.flat(Infinity as 1).filter(Boolean);
  const card = h('button', { class: 'kanban-card', type: 'button', onclick: onClick, draggable: drag ? 'true' : null },
    h('span', { class: 'kanban-card__top' }, h('span', { class: 'kanban-card__from' }, from), h('span', { class: 'kanban-card__date' }, date)),
    h('span', { class: 'kanban-card__subject' }, subject),
    snippet && h('span', { class: 'kanban-card__snippet' }, snippet),
    shown.length > 0 && h('span', { class: 'kanban-card__tags' }, shown),
  );
  return drag ? draggable(card, subject, drag) : card;
}

/** Lets a card be dragged: it fades while it is, and says when the drag starts and ends. */
function draggable(card: HTMLButtonElement, subject: string, drag: NonNullable<KanbanCardEntry['drag']>): HTMLButtonElement {
  card.addEventListener('dragstart', (event) => {
    event.dataTransfer?.setData('text/plain', subject);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
    card.classList.add('kanban-card--dragged');
    drag.onStart(card);
  });
  card.addEventListener('dragend', () => {
    card.classList.remove('kanban-card--dragged');
    drag.onEnd();
  });
  return card;
}

/** A card dropped where it waits for a choice: the card, faded, and under it what can be done. */
export function KanbanPending(card: Node, ...actions: Child[]): HTMLDivElement {
  return h('div', { class: 'kanban-pending', role: 'group' },
    h('div', { class: 'kanban-pending__card', 'aria-hidden': 'true', inert: true }, card),
    h('div', { class: 'kanban-pending__actions' }, actions),
  );
}

/** A line among the choices of a pending card, when one of them cannot be offered: why. */
export const KanbanNote = (text: Child): HTMLParagraphElement => h('p', { class: 'kanban-pending__note' }, text);
