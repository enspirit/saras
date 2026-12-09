// The emails of a thread on one sheet, each a row: an envelope when it was received, the arrow of
// an email sent when the mailbox wrote it; who wrote it, then what it starts with; when; what can
// be done with it; a chevron. Unfolded, nothing moves: the address takes the place of the first
// words, a second line says to whom, the date is said whole, and the email follows under the name
// (decision 0051).
import { Button } from '../atoms/button.ts';
import { Icon } from '../atoms/icon.ts';
import type { IconName } from '../atoms/icon.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

/** What can be done with one email, at the right of its row: an icon while it is folded, the icon and its word once unfolded. */
export interface ThreadMessageAction {
  icon: IconName;
  label: string;
  onClick: () => void;
  /** Whether it is the one chosen, where one email of the thread is: the email the reply area answers. */
  pressed?: boolean;
}

export interface ThreadMessageRow {
  who: string;
  /** What it starts with: shown while it is folded. */
  snippet: string;
  /** When it was written, in short. */
  when: string;
  /** Sent by the mailbox, from saras or a mail client: it steps back, under the arrow of an email sent. */
  sent: boolean;
  /** What its glyph says: that it was received, or sent. */
  way: string;
  /** A click on the row, or on its chevron: unfolds it, or folds it. */
  onClick: () => void;
  /** Reply where a reply is written, Ignore sender where a thread is sorted; none when nothing is done with one email. */
  action?: ThreadMessageAction;
}

/** What an email shows once unfolded. */
export interface ThreadMessageUnfolded {
  /** Its address, when it is not the name. */
  address?: string;
  /** When it was written, whole. */
  when: string;
  /** 'To … · Cc …', said as the reader sees it. */
  to: string;
  /** Its attached files, as chips. */
  files?: Child;
  /** The email itself, and what is kept under it. */
  body: Child;
}

/** Who wrote it, then its first words; unfolded, its address in their place and, under them, to whom. */
const WhoOf = (row: ThreadMessageRow, unfolded?: ThreadMessageUnfolded): HTMLSpanElement =>
  h('span', { class: 'thread-message__who' },
    h('span', { class: 'thread-message__line' }, h('strong', {}, row.who), h('span', { class: 'thread-message__second' }, unfolded ? unfolded.address : row.snippet)),
    unfolded && h('span', { class: 'thread-message__to' }, unfolded.to),
  );

/** The row itself: a click unfolds the email, or folds it. */
const RowOf = (row: ThreadMessageRow, unfolded?: ThreadMessageUnfolded): HTMLButtonElement =>
  h('button', { class: 'thread-message__row', type: 'button', 'aria-expanded': String(unfolded !== undefined), onclick: row.onClick },
    h('span', { class: 'thread-message__way', role: 'img', 'aria-label': row.way, title: row.way }, Icon(row.sent ? 'send' : 'mail', { size: 'small' })),
    WhoOf(row, unfolded),
    h('span', { class: 'thread-message__when' }, unfolded ? unfolded.when : row.when),
  );

/** What is done with the email: its icon alone on a folded row, with its word on an unfolded one. */
function ActionOf({ icon, label, onClick, pressed }: ThreadMessageAction, unfolded: boolean): HTMLButtonElement {
  const button = Button(label, { variant: 'tool', icon, iconOnly: !unfolded, onClick });
  if (pressed !== undefined) button.setAttribute('aria-pressed', String(pressed));
  return button;
}

/** The chevron, for the pointer: the row says the same to a keyboard and to a screen reader. */
const FoldOf = (unfolded: boolean, onClick: () => void): HTMLButtonElement =>
  h('button', { class: 'thread-message__fold', type: 'button', tabindex: '-1', 'aria-hidden': 'true', onclick: onClick }, Icon(unfolded ? 'chevron-down' : 'chevron-right', { size: 'small' }));

/** One email of a thread: its row and, once unfolded, its files and the email under the name. */
export function ThreadMessage(row: ThreadMessageRow, unfolded?: ThreadMessageUnfolded): HTMLElement {
  const open = unfolded !== undefined;
  return h('article', { class: cx('thread-message', row.sent && 'thread-message--sent', open && 'thread-message--open') },
    h('div', { class: 'thread-message__head' },
      RowOf(row, unfolded),
      h('span', { class: 'thread-message__actions' }, row.action && ActionOf(row.action, open), FoldOf(open, row.onClick)),
    ),
    unfolded && h('div', { class: 'thread-message__body' }, unfolded.files && h('div', { class: 'thread-message__files' }, unfolded.files), unfolded.body),
  );
}

/** The emails of a thread on one sheet, in the order they were written: a thick line stands between two. */
export const ThreadMessages = (...messages: Child[]): HTMLDivElement => h('div', { class: 'thread-messages' }, messages);
