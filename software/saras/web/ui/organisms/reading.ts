import { Avatar } from '../atoms/avatar.ts';
import { Chip } from '../atoms/chip.ts';
import { Heading } from '../atoms/text.ts';
import { h } from '../dom.ts';
import { played } from '../motion.ts';
import { TitleEditor } from '../molecules/title-editor.ts';
import type { TitleEditorOptions } from '../molecules/title-editor.ts';
import type { Child } from '../dom.ts';

export interface ReadingOptions {
  header: Child;
  /** The tool bar that goes with the header. */
  toolbar?: Child;
  /** The name of what is read (a thread, say): shown again under the same name, it is scrolled back to where it was. */
  place?: string;
  /** What must be in view once it is shown, whatever it was scrolled to: the reply being written. */
  reveal?: HTMLElement | null;
}

/** How far the thing last read was scrolled, and its name: unfolding an email shows its thread anew, and it must not jump back to its top. Another thread starts at its top. */
const scrolled = { place: '', top: 0 };

/** Keeps how far the content is scrolled, and once it is on screen, scrolls it back to where it was, then to what must be in view. */
function remembered(body: HTMLElement, place = '', reveal?: HTMLElement | null): HTMLElement {
  const top = place && place === scrolled.place ? scrolled.top : 0;
  Object.assign(scrolled, { place, top });
  body.addEventListener('scroll', () => place === scrolled.place && (scrolled.top = body.scrollTop), { passive: true });
  requestAnimationFrame(() => {
    body.scrollTop = top;
    reveal?.scrollIntoView({ block: 'nearest' });
  });
  return body;
}

/** An open thread: its header, the tool bar that goes with it, and its content, which scrolls as one. */
export const Reading = ({ header, toolbar, place, reveal }: ReadingOptions, ...content: Child[]): HTMLDivElement =>
  h('div', { class: 'reading' }, header, toolbar, remembered(h('div', { class: 'reading__body' }, content), place, reveal));

/** The thread read leaves the pane, its list no longer showing it: it fades. */
export const readingLeaving = (reading: Child): Promise<void> => played(reading instanceof Element ? reading : null, 'reading--leaving');

/** The thread that takes the place of one that left: it comes up from under, as its card does in the list. */
export function readingArriving(reading: Child): Child {
  if (reading instanceof Element) reading.classList.add('reading--arriving');
  return reading;
}

/** The top of a thread's reading pane: its title, which may be renamed in place when `rename` says how, and what is done with it, on one line while the title holds on one line there; a longer title takes the line, what is done with it goes under it. */
export function ThreadTitle({ subject, actions, rename }: { subject: string; actions?: Child; rename?: Omit<TitleEditorOptions, 'title'> }): HTMLElement {
  const title = rename ? TitleEditor({ ...rename, title: subject }) : Heading(1, subject);
  return h('header', { class: 'reading-head reading-head--thread' }, h('div', { class: 'reading-head__top' }, title, actions && h('span', { class: 'reading-head__actions' }, actions)));
}

export interface ReadingHeaderOptions {
  subject: string;
  /** Decisions about the email itself, at the end of the subject line. */
  actions?: Child;
  sender: { name: string; address?: string };
  /** 'To you · Cc Paul Novak'. */
  to?: string;
  /** The attached files, by name; each opens where its `href` leads, when it has one. */
  attachments?: { name: string; href?: string }[];
  date: string;
  /** The complete date, as a tooltip. */
  dateTitle?: string;
}

/** Top of the reading pane. */
export function ReadingHeader({ subject, actions, sender, to, attachments = [], date, dateTitle }: ReadingHeaderOptions): HTMLElement {
  return h('header', { class: 'reading-head' },
    h('div', { class: 'reading-head__top' }, Heading(1, subject), actions),
    h('div', { class: 'reading-head__sender' },
      Avatar(sender.name),
      h('div', { class: 'reading-head__who' },
        h('span', {}, h('span', { class: 'reading-head__name' }, sender.name), sender.address && [' ', h('span', { class: 'reading-head__address' }, sender.address)]),
        to && h('span', { class: 'reading-head__to' }, to),
      ),
      attachments.length > 0 && h('div', { class: 'reading-head__files' }, attachments.map(({ name, href }) => Chip(name, { icon: 'paperclip', href }))),
      h('span', { class: 'reading-head__date', title: dateTitle }, date),
    ),
  );
}
