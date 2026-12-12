import { Button } from '../atoms/button.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';
import type { RecipientFieldHandle } from './recipient-field.ts';

/** A line that is not always there: copies, blind copies. */
export interface OfferedLine {
  field: RecipientFieldHandle;
  /** The word that offers it at the end of the first line while it is closed: 'Cc', 'Bcc'. */
  offer: string;
  /** What that word does, said whole. */
  title: string;
}

export interface RecipientLinesHandle {
  element: HTMLDivElement;
  /** Shows the lines that hold an address and closes the others: to call once their addresses were set from outside. */
  settle(): void;
}

/**
 * The recipients of a message, one line each over the whole width. The first is always there; the others are offered by a word
 * at its end, and a click opens the line with the member in it. A line that holds an address is always shown, and stays once emptied.
 * A new email has lines more (HeadLine): the mailbox it leaves from `before` them, its subject `after`.
 */
export function RecipientLines(first: RecipientFieldHandle, offered: OfferedLine[], { before, after }: { before?: Child; after?: Child } = {}): RecipientLinesHandle {
  const opened = new Set<OfferedLine>();
  const open = (line: OfferedLine): void => (opened.add(line), show(), line.field.focus());
  const offers = offered.map((line) => Button(line.offer, { variant: 'ghost', size: 'small', title: line.title, onClick: () => open(line) }));
  // A line once shown stays, even emptied: it does not close under the hands that empty it.
  const show = (): void => offered.forEach((line, place) => {
    if (line.field.getValues().length) opened.add(line);
    line.field.element.hidden = !opened.has(line);
    offers[place]!.hidden = opened.has(line);
  });
  for (const line of offered) line.field.onChange(show);
  show();
  const element = h('div', { class: 'recipient-lines' },
    before,
    h('div', { class: 'recipient-lines__first' }, first.element, h('span', { class: 'recipient-lines__offers' }, offers)),
    offered.map((line) => line.field.element),
    after,
  );
  return { element, settle: () => (opened.clear(), show()) };
}
