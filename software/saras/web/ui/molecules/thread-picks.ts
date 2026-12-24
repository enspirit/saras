// Conversations one of which is chosen, in a dialog: the same cards as in a list, in a frame of their own that scrolls. A click on one chooses
// it, and it stands out as the conversation open does in a list.
import { ThreadCard } from './thread-card.ts';
import type { ThreadCardEntry } from './thread-card.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { Text } from '../atoms/text.ts';

/** One conversation to choose: what choosing it means, and its card. */
export interface ThreadPick {
  value: number;
  entry: ThreadCardEntry;
}

export interface ThreadPicksOptions {
  /** What is chosen, said to who cannot see the cards. */
  label: string;
  picks: ThreadPick[];
  /** What the frame holds when there is none to choose (an EmptyState). */
  empty: Child;
  /** What is said under them, when they are not all there is. */
  more?: Child;
  /** The one chosen already, when it is among them. */
  chosen?: number;
  onPick: (value: number) => void;
}

export function ThreadPicks({ label, picks, empty, more, chosen, onPick }: ThreadPicksOptions): HTMLDivElement {
  const cards = picks.map(({ value, entry }) => ThreadCard({ ...entry, onClick: () => (press(value), onPick(value)) }));
  const press = (value?: number): void => picks.forEach((pick, place) => {
    cards[place]!.setAttribute('aria-pressed', String(pick.value === value));
  });
  press(chosen);
  return h('div', { class: 'thread-picks', role: 'group', 'aria-label': label }, cards.length ? [cards, more && h('div', { class: 'thread-picks__more' }, Text({ muted: true, small: true }, more))] : empty);
}
