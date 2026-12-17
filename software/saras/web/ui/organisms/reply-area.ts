import { Button } from '../atoms/button.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface ReplyAreaOptions {
  /** Accessible name of the region. */
  label: string;
  /** A notice above everything, e.g. what to try first. */
  notice?: Child;
  /** To whom it goes: the lines of its recipients (RecipientLines). */
  recipients: Child;
  /** The editor, and what follows it when the proposal was edited. */
  write: Child;
  /** The files attached to it, which wait to be sent: nothing shows while there is none. */
  files?: Child;
  /** The AI help. */
  help: Child;
  /** The name of the button that shows the AI help where it is folded, on a phone: there it waits to be asked for. */
  helpLabel?: string;
  /** Send, what must be settled first, and how the draft stands. */
  actions: Child;
  /** What takes back rather than sends, at the far end of the actions: dropping the draft. */
  aside?: Child;
  /** The only row of its sheet, as a new email is: on a phone it takes the height left, under no row of its own. */
  alone?: boolean;
}

/** The sparkle that unfolds the AI help, and folds it again: on a small screen only, where the help is folded until asked for. */
function helpToggle(label: string): HTMLButtonElement {
  const toggle = Button(label, { variant: 'ghost', icon: 'sparkles', iconOnly: true });
  toggle.classList.add('reply-area__help-toggle');
  toggle.setAttribute('aria-expanded', 'false');
  // The text keeps the keyboard: the line does not move under the finger, and the help unfolds over what is being written.
  toggle.addEventListener('mousedown', (event) => event.preventDefault());
  toggle.addEventListener('click', () => {
    const open = toggle.closest('.reply-area')?.classList.toggle('reply-area--help-open') ?? false;
    toggle.setAttribute('aria-expanded', String(open));
  });
  return toggle;
}

/**
 * The reply area: a page of the thread's sheet, under the row of the reply being written. It is as long as what is written,
 * and scrolls with the thread; its actions stay at the bottom of the place the thread is read in, so that Send never needs scrolling.
 */
export function ReplyArea({ label, notice, recipients, write, files, help, helpLabel, actions, aside, alone }: ReplyAreaOptions): HTMLElement {
  return h('section', { class: cx('reply-area', alone && 'reply-area--alone'), 'aria-label': label },
    notice && h('div', { class: 'reply-area__notice' }, notice),
    h('div', { class: 'reply-area__recipients' }, recipients),
    h('div', { class: 'reply-area__write' }, write),
    files && h('div', { class: 'reply-area__files' }, files),
    help && h('div', { class: 'reply-area__help' }, help),
    h('div', { class: 'reply-area__actions' }, actions, help && helpLabel && helpToggle(helpLabel), aside && h('div', { class: 'reply-area__aside' }, aside)),
  );
}
