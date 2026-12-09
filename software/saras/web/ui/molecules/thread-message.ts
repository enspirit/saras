// One email of a thread as a box of its own. Folded, it is a row (when, who, what it starts with,
// where it was sent from, a chevron). Unfolded, the row becomes its head (who wrote it, from which
// address, when, to whom) and the email follows in the same box: one header, not two.
import { Avatar } from '../atoms/avatar.ts';
import { Badge } from '../atoms/badge.ts';
import type { BadgeTone } from '../atoms/badge.ts';
import { Icon } from '../atoms/icon.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface ThreadMessageRow {
  when: string;
  who: string;
  snippet: string;
  /** Written by a member, so tinted and marked with an arrow. */
  sent: boolean;
  /** Where it was sent from, as a tag: saras or the mailbox. */
  origin?: { label: string; tone: BadgeTone };
  unfolded: boolean;
  onClick: () => void;
}

export interface ThreadMessageHead {
  who: string;
  /** Its address, when it is not the name. */
  address?: string;
  when: string;
  /** 'To … · Cc …', said as the reader sees it. */
  to: string;
}

/** The folded row of one email: a click unfolds it. */
const RowOf = ({ when, who, snippet, sent, origin, unfolded, onClick }: ThreadMessageRow): HTMLElement =>
  h('button', { class: 'thread-message__row', type: 'button', 'aria-expanded': String(unfolded), onclick: onClick },
    h('span', { class: 'thread-message__when' }, when),
    h('span', { class: 'thread-message__who' }, sent && Icon('send', { size: 'small' }), who),
    h('span', { class: 'thread-message__snippet' }, snippet),
    origin && Badge(origin.label, origin.tone),
    Icon('chevron-right', { size: 'small' }),
  );

/** The head of an unfolded email: a click folds it. */
const HeadOf = ({ who, address, when, to }: ThreadMessageHead, onClick: () => void): HTMLElement =>
  h('button', { class: 'thread-message__head', type: 'button', 'aria-expanded': 'true', onclick: onClick },
    Avatar(who),
    h('div', { class: 'thread-message__who-line' },
      h('span', { class: 'thread-message__name-line' }, h('strong', {}, who), address && h('span', { class: 'thread-message__address' }, address)),
      h('span', { class: 'thread-message__to' }, when, ' · ', to),
    ),
    Icon('chevron-down', { size: 'small' }),
  );

/** The box of one email: its row when folded; its head, then its body, when unfolded. */
export function ThreadMessage(row: ThreadMessageRow, head?: ThreadMessageHead, body?: Child): HTMLElement {
  const open = row.unfolded && head !== undefined;
  return h('article', { class: cx('thread-message', row.sent && 'thread-message--sent', open && 'thread-message--open') },
    open ? HeadOf(head, row.onClick) : RowOf(row),
    open && h('div', { class: 'thread-message__body' }, body),
  );
}
