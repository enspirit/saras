// One conversation, said the same way as a line of a list and as a card of a kanban, as a mail app says one: whom it is with, as an
// avatar; on its first line who wrote in it, how many emails it holds and when its last one was written; its title; how that last email
// starts; then where it stands between them and us, in words, its values, the mailbox it is in where that tells it apart, and
// what stands out of it. Unread, its names and its title are strong (decision 0119).
import { Avatar } from '../atoms/avatar.ts';
import { Icon } from '../atoms/icon.ts';
import { ThreadState } from '../atoms/thread-state.ts';
import type { ThreadStateIs } from '../atoms/thread-state.ts';
import { played } from '../motion.ts';
import { Ticking } from '../ticking.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface ThreadCardEntry {
  /** Its title; whom it is with, by name, whose avatar it shows; and who wrote in it, on its first line: whom it is with, then who wrote its last email when that is someone else. */
  title: string;
  with: string;
  party: string;
  /** Where it stands: who wrote last, or what is being written, by a member or by the AI; and that in words. None, where every card around says it alike. */
  state?: { is: ThreadStateIs; label: string };
  /** How its last email starts. */
  snippet: string;
  /** Chips: the values of the conversation. */
  tags?: Child[];
  /**
   * When its last email was written, said short: its time today, its day otherwise; and all of it in a sentence, where the pointer rests,
   * whether that one was sent, by us, or received. Given as words to ask, it is said again every minute.
   */
  dates: { last: string | (() => string); title: string };
  /** How many emails it holds, beside its names when more than one, and that in words where the pointer rests; and in words what it holds, when that is to be said at its end (the files of a new email). */
  emails?: { count: number; label: string };
  count?: string;
  /**
   * What stands out of it, in words, at its end: how many of its emails are unread, with the disc, its names and its title then strong (decision 0112);
   * or, while a moment is highlighted, what changed since, a disc of the accent when emails of theirs came in, a ring when ours left. Never both.
   */
  fresh?: { label: string; ours: boolean; unread?: boolean };
  /** While something is highlighted, a card where it is not: quieter. */
  faded?: boolean;
  /** Short name of the mailbox it arrived in, with its full address as a tooltip: said only where there are several to tell apart. One every member uses has the glyph of several people. */
  mailbox?: { label: string; title: string; shared: boolean };
  current?: boolean;
  /** As a card of a kanban, raised on its column, its avatar on its first line; a line of a list otherwise, its avatar before it. */
  raised?: boolean;
  onClick?: () => void;
  /** Told when the conversation is about to be opened: the pointer rests on it, or presses it. What opening it needs can be asked for by then. */
  onComing?: () => void;
  /** Words searched: marked where the title, the names and the snippet hold them. */
  marks?: string[];
  /** When the card can be dragged to another column: told when the drag starts and ends. */
  drag?: { onStart: (card: HTMLElement) => void; onEnd: () => void };
}

/** The card of the conversation open, in a list or a kanban, no longer says it is unread: all of it was read (decision 0112). */
export function currentCardRead(): void {
  for (const card of document.querySelectorAll('.thread-card[aria-current="true"]')) {
    card.classList.remove('thread-card--unread');
    card.querySelector('.thread-card__fresh--unread')?.remove();
  }
}

/** A box over the avatar of a conversation, to act on several at once, as a mail app has it. `shown`: once any is ticked, a ring around every avatar says it can be. */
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

/** When its last email was written: whose it was, the state of the card says. */
const DateOf = ({ last, title }: ThreadCardEntry['dates']): HTMLElement =>
  h('span', { class: 'thread-card__date', role: 'img', title, 'aria-label': title }, typeof last === 'string' ? last : Ticking(last));

/** What stands out of it: a disc, or a ring, then its words. */
const FreshOf = ({ label, ours, unread }: NonNullable<ThreadCardEntry['fresh']>): HTMLElement =>
  h('span', { class: cx('thread-card__fresh', ours && 'thread-card__fresh--ours', unread && 'thread-card__fresh--unread') }, label);

/** Its first line: who wrote in it, how many emails it holds, then when its last one was written. */
const TopOf = ({ party, emails, dates, marks }: ThreadCardEntry): HTMLElement =>
  h('span', { class: 'thread-card__top' },
    h('span', { class: 'thread-card__names' }, marked(party, marks)),
    emails && emails.count > 1 && h('span', { class: 'thread-card__emails', role: 'img', title: emails.label, 'aria-label': emails.label }, `(${emails.count})`),
    DateOf(dates),
  );

/** Its last line: where it stands and its values; at its end the mailbox, where it is said, then what stands out of it, or what it holds. */
function FootOf({ state, tags = [], mailbox, fresh, count }: ThreadCardEntry): HTMLElement {
  const chips = tags.flat(Infinity as 1).filter(Boolean);
  return h('span', { class: 'thread-card__foot' },
    state && ThreadState(state.label, state.is), chips,
    h('span', { class: 'thread-card__aside' },
      mailbox && h('span', { class: 'thread-card__mailbox', title: mailbox.title }, Icon(mailbox.shared ? 'users' : 'mail', { size: 'small' }), mailbox.label),
      fresh ? FreshOf(fresh) : count && h('span', { class: 'thread-card__count' }, count),
    ),
  );
}

export function ThreadCard(entry: ThreadCardEntry): HTMLButtonElement {
  const { title, snippet, current, raised, faded, fresh, onClick, onComing, marks, drag } = entry;
  const card = h('button', { class: cx('thread-card', raised && 'thread-card--raised', faded && 'thread-card--faded', fresh?.unread && 'thread-card--unread'), type: 'button', 'aria-current': current ? 'true' : null, onclick: onClick, draggable: drag ? 'true' : null },
    Avatar(entry.with, { toned: true }),
    TopOf(entry),
    h('span', { class: 'thread-card__title' }, marked(title, marks)),
    snippet && h('span', { class: 'thread-card__snippet' }, marked(snippet, marks)),
    FootOf(entry),
  );
  if (onComing) expected(card, onComing);
  return drag ? draggable(card, title, drag) : card;
}

/** A conversation of a list that can be ticked: its box, over its avatar, then the conversation itself. */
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
