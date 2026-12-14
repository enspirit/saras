import { append, cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { Icon } from '../atoms/icon.ts';
import { SegmentedChoice } from './segmented.ts';

/** The body of an email, scrollable when long. */
export const Message = (prose: Child): HTMLDivElement => h('div', { class: 'message' }, prose);

/**
 * An email as it was written, in a frame of its own: a document the server rebuilt, which
 * runs nothing and asks nothing of any host. Its links open in a tab of their own. Nothing of
 * that document can be read from here, its height included: given the `lines` its text says, the
 * frame is as tall as those, and scrolls by itself past them; without, it fills what holds it.
 * On a dark screen a veil dims its white a little: nothing of the page can be restyled.
 */
export function MessageAsWritten(src: string, title: string, lines?: number): HTMLDivElement {
  const page = h('iframe', { class: 'message-frame__page', src, title, sandbox: 'allow-popups allow-popups-to-escape-sandbox', referrerpolicy: 'no-referrer' });
  const frame = h('div', { class: cx('message-frame', lines ? 'message-frame--fitted' : null) }, page);
  if (lines) frame.style.setProperty('--message-lines', String(lines));
  return frame;
}

export interface MessageView {
  label: string;
  /** Made when the view is first chosen. */
  show: () => Child;
}

/** Something said of every view, in a few words; `explanation` says why, to whoever asks. */
export interface MessageNote { label: string; explanation: string; }

const Note = (note: MessageNote): HTMLElement =>
  h('span', { class: 'message-views__note', title: note.explanation }, Icon('eye-off', { size: 'small' }), note.label, h('span', { class: 'sr-only' }, `: ${note.explanation}`));

/**
 * One email on one sheet, seen one way at a time, the first to begin with: which way is chosen
 * in the sheet's bar, beside `note`. With a single view and nothing to note, the sheet has no bar.
 */
export function MessageViews(views: MessageView[], note?: MessageNote): HTMLDivElement {
  const shown = h('div', { class: 'message-views__shown' });
  const switched = SegmentedChoice(views.map((view, index) => ({ value: String(index), label: view.label })), { small: true, onChoose: (index) => choose(Number(index)) });
  const choose = (chosen: number): void => {
    switched.press(String(chosen));
    shown.replaceChildren();
    append(shown, views[chosen]?.show());
  };
  choose(0);
  const choice = views.length > 1 && switched.element;
  const bar = (choice || note) && h('div', { class: 'message-views__bar' }, choice, note && Note(note));
  return h('div', { class: 'message-views' }, bar, shown);
}
