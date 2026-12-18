// One conversation, said the same way as a line of a list and as a card of a kanban: its title and where
// it stands between them and us, in words; its last two emails, as a dialogue read downwards: the one
// before, quieter, on a line, then the last, who wrote it and how it starts, so that a card changes as soon as somebody answers; its values; then, under a line, when it began and when that last email was received
// or sent (how long ago, under a day), the shared mailbox it is in where that tells it apart, and how many emails it holds.
import { Icon } from '../atoms/icon.ts';
import { ThreadState } from '../atoms/thread-state.ts';
import type { ThreadStateIs } from '../atoms/thread-state.ts';
import { played } from '../motion.ts';
import { Ticking } from '../ticking.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface ThreadCardEntry {
  /** Its title, then who wrote its last email: by name, or whom it went to when we wrote it first. */
  title: string;
  party: string;
  /** Where it stands: who wrote last, or what is being written, by a member or by the AI; and that in words. */
  state: { is: ThreadStateIs; label: string };
  /** How its last email starts. */
  snippet: string;
  /** The email before it, said the same way: none when it is the only one. */
  before?: { who: string; text: string };
  /** Chips: the values of the conversation. */
  tags?: Child[];
  /**
   * When it began, unless it holds one email, and when its last email was written, both said short; and all of it in a sentence, where the pointer rests: whether that one was sent, by us, or received.
   * The last one, given as words to ask, is said again every minute: *2 h ago* while it is fresh.
   */
  dates: { started?: string; last: string | (() => string); title: string };
  /** How many emails it holds, in words. */
  count: string;
  /**
   * What is highlighted of it, in words, in the place of its count: what changed since the moment highlighted, a disc of the accent when emails
   * of theirs came in, a ring when ours left; or, while what is unread is highlighted, how many of its emails are, with the disc (decision 0112).
   */
  fresh?: { label: string; ours: boolean; unread?: boolean };
  /** While something is highlighted, a card where it is not: quieter. */
  faded?: boolean;
  /** Short name of the shared mailbox it arrived in, with its full address as a tooltip: said only where there are several to tell apart. */
  shared?: { label: string; title: string };
  current?: boolean;
  /** As a card of a kanban, raised on its column; a line of a list otherwise. */
  raised?: boolean;
  onClick?: () => void;
  /** Told when the conversation is about to be opened: the pointer rests on it, or presses it. What opening it needs can be asked for by then. */
  onComing?: () => void;
  /** Words searched: marked where the title, the names and the snippets hold them. */
  marks?: string[];
  /** When the card can be dragged to another column: told when the drag starts and ends. */
  drag?: { onStart: (card: HTMLElement) => void; onEnd: () => void };
}

/** The card of the conversation open, in a list or a kanban, no longer says it is unread: all of it was read (decision 0112). */
export const currentCardRead = (): void => document.querySelectorAll('.thread-card[aria-current="true"] .thread-card__fresh--unread').forEach((said) => said.remove());

/** A box before a conversation, to act on several at once. `shown`: always, rather than when hovered (once any is ticked). */
export interface ThreadTick {
  checked: boolean;
  label: string;
  shown: boolean;
  /** `range`: the shift key was held, to tick every conversation since the last one ticked. */
  onToggle: (range: boolean) => void;
}

const escaped = (word: string): string => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A text with the words searched marked in it, whatever their case. */
function marked(text: string, words: string[] = []): Child {
  if (!words.length) return text;
  const pattern = new RegExp(`(${words.map(escaped).join('|')})`, 'gi');
  return text.split(pattern).map((part, index) => (index % 2 ? h('mark', { class: 'thread-card__mark' }, part) : part));
}

/** When it began, an arrow, then when its last email was written: whose it was, the state of the card says. A conversation of one email says that one alone. */
const DatesOf = ({ started, last, title }: ThreadCardEntry['dates']): HTMLElement =>
  h('span', { class: 'thread-card__dates', role: 'img', title, 'aria-label': title },
    started && [started, Icon('arrow-right', { size: 'small' })],
    typeof last === 'string' ? last : Ticking(last),
  );

/** What is highlighted of it: a disc, or a ring, then its words. */
const FreshOf = ({ label, ours, unread }: NonNullable<ThreadCardEntry['fresh']>): HTMLElement =>
  h('span', { class: cx('thread-card__fresh', ours && 'thread-card__fresh--ours', unread && 'thread-card__fresh--unread') }, label);

/** Under a line: its dates to the left; to the right the shared mailbox, where it is said, then how many emails, or what changed since the moment highlighted. */
const FootOf = ({ dates, shared, count, fresh }: ThreadCardEntry): HTMLElement =>
  h('span', { class: 'thread-card__foot' },
    DatesOf(dates),
    h('span', { class: 'thread-card__aside' },
      shared && h('span', { class: 'thread-card__shared', title: shared.title }, Icon('users', { size: 'small' }), shared.label),
      fresh ? FreshOf(fresh) : h('span', { class: 'thread-card__count' }, count),
    ),
  );

/** An email of the conversation as a line of dialogue: who wrote it, then how it starts. The last one is said on two lines; the one before it, above it, on one, quieter. */
const SaidOf = (who: string, text: string, last: boolean, marks?: string[]): HTMLElement =>
  h('span', { class: cx('thread-card__said', !last && 'thread-card__said--before') }, h('span', { class: 'thread-card__who' }, marked(who, marks)), ' ', marked(text, marks));

export function ThreadCard(entry: ThreadCardEntry): HTMLButtonElement {
  const { party, title, state, snippet, before, tags = [], current, raised, faded, onClick, onComing, marks, drag } = entry;
  const chips = tags.flat(Infinity as 1).filter(Boolean);
  const card = h('button', { class: cx('thread-card', raised && 'thread-card--raised', faded && 'thread-card--faded'), type: 'button', 'aria-current': current ? 'true' : null, onclick: onClick, draggable: drag ? 'true' : null },
    h('span', { class: 'thread-card__head' }, h('span', { class: 'thread-card__title' }, marked(title, marks)), ThreadState(state.label, state.is)),
    before && SaidOf(before.who, before.text, false, marks),
    SaidOf(party, snippet, true, marks),
    chips.length > 0 && h('span', { class: 'thread-card__tags' }, chips),
    FootOf(entry),
  );
  if (onComing) expected(card, onComing);
  return drag ? draggable(card, title, drag) : card;
}

/** A conversation of a list that can be ticked: its box, then the conversation itself. */
export function TickableThreadCard(entry: ThreadCardEntry, tick: ThreadTick): HTMLDivElement {
  const box = h('input', { class: 'checkbox thread-card__tick', type: 'checkbox', checked: tick.checked, 'aria-label': tick.label });
  box.addEventListener('click', (event) => tick.onToggle(event.shiftKey));
  const state = tick.checked ? 'thread-card-row thread-card-row--ticked' : tick.shown ? 'thread-card-row thread-card-row--ticking' : 'thread-card-row';
  return h('div', { class: state }, box, ThreadCard(entry));
}

/** A card, or the row of one that is ticked, leaves its list: it slides away, then the ones under it take its place. */
export function cardLeaving(card: HTMLElement | null | undefined): Promise<void> {
  card?.style.setProperty('--thread-card-height', `${card.offsetHeight}px`);
  return played(card, 'thread-card--leaving');
}

/** How long a pointer rests on a card before it is taken as about to open it, in milliseconds: one that only crosses the list says nothing. */
const RESTS_AFTER = 80;

/** Says that a card is about to be opened: a pointer rests on it, or presses it, which comes before the click. Once pressed, it is not said again for resting. */
function expected(card: HTMLButtonElement, coming: () => void): void {
  let resting: ReturnType<typeof setTimeout> | undefined;
  card.addEventListener('pointerenter', () => (resting = setTimeout(coming, RESTS_AFTER)));
  card.addEventListener('pointerleave', () => clearTimeout(resting));
  card.addEventListener('pointerdown', () => (clearTimeout(resting), coming()));
}

/** Lets a card be dragged: it fades while it is, and says when the drag starts and ends. */
function draggable(card: HTMLButtonElement, title: string, drag: NonNullable<ThreadCardEntry['drag']>): HTMLButtonElement {
  card.addEventListener('dragstart', (event) => {
    event.dataTransfer?.setData('text/plain', title);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
    card.classList.add('thread-card--dragged');
    drag.onStart(card);
  });
  card.addEventListener('dragend', () => {
    card.classList.remove('thread-card--dragged');
    drag.onEnd();
  });
  return card;
}
