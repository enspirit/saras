import { Button } from '../atoms/button.ts';
import { Icon } from '../atoms/icon.ts';
import type { IconName } from '../atoms/icon.ts';
import { cx, h } from '../dom.ts';

/** The one thing a notice offers next: a word that takes back what it says, or what may follow it. */
export interface NoticeAction {
  label: string;
  onClick: () => void;
  /** For how long it may be taken, in seconds, when it may not always: a word that takes something back leaves with its time. */
  lasts?: number;
}

/** What a notice says: what was done, of what, and the one thing it offers next; or what went wrong. */
export interface Noticed {
  said: string;
  /** What it was done to, quieter, cut where its line ends. */
  what?: string;
  icon?: IconName;
  action?: NoticeAction;
  error?: boolean;
}

/** What a page says through its notice: a message, an error, and the word it offers. */
export type Say = (message: string, isError?: boolean, action?: NoticeAction) => void;

export interface NoticeCard {
  element: HTMLDivElement;
  show(noticed: Noticed): void;
  say: Say;
  hide(): void;
}

/** How long a notice that offers nothing and says no error stays, in seconds: it was read in passing. Any other stays until closed or replaced. */
const PASSING_SECONDS = 4;

/** The card as one notice draws it: its icon, what it says, its ×, and under them what it offers. */
function drawn({ said, what, icon, action, error }: Noticed, hide: () => void, closeLabel: string): Node[] {
  const close = Button(closeLabel, { variant: 'ghost', size: 'small', icon: 'x', iconOnly: true, onClick: hide });
  const text = h('span', { class: 'notice-card__text' }, h('strong', null, said), what && h('span', { class: 'notice-card__what' }, what));
  const act = action && h('span', { class: 'notice-card__actions' }, Button(action.label, { size: 'small', onClick: () => (hide(), action.onClick()) }));
  return [Icon(icon ?? (error ? 'circle-alert' : 'check')), text, close, ...(act ? [act] : [])];
}

/**
 * A small card that says what was just done, and offers what may follow, or says what went wrong (decision 0123): light, at the
 * foot of the page, above the bar of the boxes on a phone, in the corner at the bottom right of a wide screen. One at a time: the next
 * replaces it. What offers something, or says an error, stays until it is closed, unless what it offers has a time;
 * the rest leaves after a few seconds. One per page, put
 * back by the frame each time it is drawn, and at the foot of the screen where there is no frame.
 */
export function createNoticeCard(closeLabel: () => string, { inPlace = false }: { inPlace?: boolean } = {}): NoticeCard {
  const element = h('div', { class: cx('notice-card', inPlace && 'notice-card--in-place'), role: 'status', 'aria-live': 'polite', hidden: true });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const hide = (): void => void (clearTimeout(timer), (element.hidden = true), element.replaceChildren());
  const show = (noticed: Noticed): void => {
    clearTimeout(timer);
    element.replaceChildren(...drawn(noticed, hide, closeLabel()));
    element.classList.toggle('notice-card--error', Boolean(noticed.error));
    if (!element.isConnected) document.body.append(element);
    element.hidden = false;
    const lasts = noticed.action ? noticed.action.lasts : noticed.error ? undefined : PASSING_SECONDS;
    if (lasts && !inPlace) timer = setTimeout(hide, lasts * 1000);
  };
  const say: Say = (said, error = false, action) => show({ said, error, action });
  return { element, show, say, hide };
}
