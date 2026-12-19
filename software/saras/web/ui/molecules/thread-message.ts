// The emails of a thread on one sheet, each a row, as a mail app has them (decision 0119): the avatar of who wrote it, with
// the arrow of an email sent, in a ring, at its foot when the mailbox wrote it (decision 0059); who wrote it, and when at the end of the
// line; under it what it starts with; what can be done with it; a chevron. Unfolded, nothing moves: the address follows the name, the second
// line says to whom, the date is said whole, and the email follows under the name (decision 0051). A reply that waits, or is being written, is a row too, under the email it answers;
// the middle of a long thread stands behind its number (decision 0055). So is a reply that is leaving,
// with what its sender may still do in the place of its action (decision 0060).
import { Avatar } from '../atoms/avatar.ts';
import { Button } from '../atoms/button.ts';
import { Icon } from '../atoms/icon.ts';
import type { IconName } from '../atoms/icon.ts';
import { ThreadState } from '../atoms/thread-state.ts';
import type { ThreadStateIs } from '../atoms/thread-state.ts';
import { WayMark } from '../atoms/way-mark.ts';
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
  /** Sent by the mailbox, from saras or a mail client: the arrow of an email sent, in a ring, at the foot of its avatar. */
  sent: boolean;
  /** What its glyph says: that it was received, or sent. */
  way: string;
  /** Folded and unread: its first words bolder (decision 0112). */
  unread?: boolean;
  /** A click on the row, or on its chevron: unfolds it, or folds it. None on a row that stays as it is: the reply being written. */
  onClick?: () => void;
  /** Reply where a reply is written, Ignore sender where a thread is sorted; none when nothing is done with one email. */
  action?: ThreadMessageAction;
  /** What stands in the place of its action, when a button does not say it: the switch of the reply being written, to one or to all. */
  control?: Child;
  /** What else is done with it, in a menu after its action, once it is unfolded: a rule for its sender. */
  more?: Child;
  /** Its glyph, in the place of an avatar, when it is neither received nor sent yet: the pencil of a reply that waits, or is being written. */
  glyph?: IconName;
  /** Where it stands, in a pill before its first words: a draft kept, a proposal of the AI; or the pill of a reply that is leaving, which counts by itself (thread-leaving.ts). */
  state?: { label: string; is: ThreadStateIs } | HTMLElement;
  /** Whether it is leaving, sent and not left yet: its mark is dashed, as what is not done. */
  leaving?: boolean;
  /** What runs under the row, edge to edge: the line of a reply that is leaving. */
  line?: Child;
}

/** What an email shows once unfolded. */
export interface ThreadMessageUnfolded {
  /** Its address, when it is not the name. */
  address?: string;
  /** When it was written, whole. */
  when: string;
  /** 'To … · Cc …', said as the reader sees it; none where what is under the row says it. */
  to?: string;
  /** Its attached files, as chips. */
  files?: Child;
  /** The email itself, and what is kept under it. */
  body: Child;
  /** Whether the body takes the whole width of the sheet, edge to edge: the reply area does. */
  flush?: boolean;
  /** Whether it takes the height the place it is read in leaves free, down to its bottom: the email last unfolded does. */
  fills?: boolean;
}

/** Who wrote it, where it stands, and its address once unfolded; under them its first words, or once unfolded to whom. */
const WhoOf = (row: ThreadMessageRow, unfolded?: ThreadMessageUnfolded): HTMLSpanElement =>
  h('span', { class: 'thread-message__who' },
    h('span', { class: 'thread-message__line' }, h('strong', {}, row.who), row.state && h('span', { class: 'thread-message__state' }, row.state instanceof HTMLElement ? row.state : ThreadState(row.state.label, row.state.is)), unfolded?.address && h('span', { class: 'thread-message__address' }, unfolded.address)),
    unfolded ? unfolded.to && h('span', { class: 'thread-message__to' }, unfolded.to) : row.snippet && h('span', { class: 'thread-message__second' }, row.snippet),
  );

/** Who wrote it, as their avatar, the arrow of an email sent at its foot when it is ours; a glyph instead when it is no email yet. */
function MarkOf(row: ThreadMessageRow): HTMLSpanElement {
  if (row.glyph) return h('span', { class: 'thread-message__way' }, WayMark(row.glyph, { ours: row.sent, dashed: row.leaving, label: row.way }));
  return h('span', { class: 'thread-message__way', role: 'img', 'aria-label': row.way, title: row.way },
    Avatar(row.who, { toned: true }),
    row.sent && h('span', { class: 'thread-message__badge' }, WayMark('send', { ours: true, dashed: row.leaving, small: true })),
  );
}

/** The row itself: a click unfolds the email, or folds it; a row that stays as it is is no button. */
function RowOf(row: ThreadMessageRow, unfolded?: ThreadMessageUnfolded): HTMLElement {
  const said = [MarkOf(row), WhoOf(row, unfolded), h('span', { class: 'thread-message__when' }, unfolded ? unfolded.when : row.when)];
  if (!row.onClick) return h('div', { class: 'thread-message__row thread-message__row--still' }, said);
  return h('button', { class: cx('thread-message__row', row.unread && 'thread-message__row--unread'), type: 'button', 'aria-expanded': String(unfolded !== undefined), onclick: row.onClick }, said);
}

/** What is done with the email: its icon alone on a folded row, with its word on an unfolded one. */
function ActionOf({ icon, label, onClick, pressed }: ThreadMessageAction, unfolded: boolean): HTMLButtonElement {
  const button = Button(label, { variant: 'tool', icon, iconOnly: !unfolded, onClick });
  if (pressed !== undefined) button.setAttribute('aria-pressed', String(pressed));
  return button;
}

/** The chevron, for the pointer: the row says the same to a keyboard and to a screen reader. */
function FoldOf(unfolded: boolean, onClick: () => void): HTMLSpanElement {
  const button = Button('', { variant: 'ghost', size: 'small', icon: unfolded ? 'chevron-down' : 'chevron-right', iconOnly: true, onClick });
  button.tabIndex = -1;
  return h('span', { class: 'thread-message__fold', 'aria-hidden': 'true' }, button);
}

/** One email of a thread: its row and, once unfolded, its files and the email under the name. */
export function ThreadMessage(row: ThreadMessageRow, unfolded?: ThreadMessageUnfolded): HTMLElement {
  const open = unfolded !== undefined;
  return h('article', { class: cx('thread-message', row.sent && 'thread-message--sent', open && 'thread-message--open', unfolded?.fills && 'thread-message--fills') },
    h('div', { class: 'thread-message__head' },
      RowOf(row, unfolded),
      h('span', { class: 'thread-message__actions' }, row.control ?? (row.action && ActionOf(row.action, open)), open && row.more, row.onClick && FoldOf(open, row.onClick)),
    ),
    row.line,
    unfolded && h('div', { class: cx('thread-message__body', unfolded.flush && 'thread-message__body--flush') }, unfolded.files && h('div', { class: 'thread-message__files' }, unfolded.files), unfolded.body),
  );
}

/** The emails folded in the middle of a long thread, behind their number: a click brings their rows back. `label` says what the click does. */
export const ThreadFold = (count: number, words: string, label: string, onClick: () => void): HTMLButtonElement =>
  h('button', { class: 'thread-fold', type: 'button', 'aria-label': label, title: label, onclick: onClick }, h('span', { class: 'thread-fold__count' }, String(count)), h('span', { class: 'thread-fold__words' }, words));

/** Above the first email written since the moment highlighted: a band of the accent that says it; every email under it is unfolded. */
export const ThreadSince = (words: string): HTMLDivElement => h('div', { class: 'thread-since', role: 'separator', 'aria-label': words }, Icon('history', { size: 'small' }), words);

/** The end of the sheet, under the last email: what is done next with the thread, Reply where one is written. */
export const ThreadFoot = (...actions: Child[]): HTMLDivElement => h('div', { class: 'thread-foot' }, actions);

/** What the foot offers beside a reply, at its end: it goes under the reply buttons, whole, where the sheet is narrow. */
export const ThreadFootAside = (...actions: Child[]): HTMLSpanElement => h('span', { class: 'thread-foot__aside' }, actions);

/** The emails of a thread on one sheet, in the order they were written, with what stands between them: a thick line separates two rows. */
export const ThreadMessages = (...messages: Child[]): HTMLDivElement => h('div', { class: 'thread-messages' }, messages);
