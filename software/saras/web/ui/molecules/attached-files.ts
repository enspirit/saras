import { Button } from '../atoms/button.ts';
import { Chip } from '../atoms/chip.ts';
import { Muted, Small } from '../atoms/text.ts';
import { h } from '../dom.ts';

/** A file as it is shown while it waits to be sent. */
export interface AttachedFile {
  id: number;
  name: string;
  /** In bytes. */
  size: number;
}

export interface AttachedFilesOptions {
  /** The word of the button that attaches, and the name of the list. */
  label: string;
  /** The language sizes are said in. */
  language: string;
  files?: AttachedFile[];
  /** What the button says when it is pointed at: how much a message carries. */
  hint?: string;
  /** What is said after the files of how much they weigh together, of what a message carries: nothing is said without it. */
  total?: (bytes: number) => string;
  /** Accessible name of what takes a file away. */
  removeLabel: (name: string) => string;
  /** Files were chosen, or dropped on the list. */
  onPick: (files: File[]) => void;
  onRemove: (file: AttachedFile) => void;
}

export interface AttachedFilesHandle {
  /** The files that wait, a chip each: hidden while there is none. */
  element: HTMLElement;
  /** What opens the choice of files. */
  button: HTMLButtonElement;
  /** Shows these files, in place of those shown. */
  set(files: AttachedFile[]): void;
  count(): number;
}

/** A size as it is said: in kilobytes, in megabytes from one up. */
export function sizeSaid(bytes: number, language: string): string {
  const mega = bytes >= 1024 * 1024;
  const said = new Intl.NumberFormat(language, { style: 'unit', unit: mega ? 'megabyte' : 'kilobyte', maximumFractionDigits: mega ? 1 : 0 });
  return said.format(mega ? bytes / (1024 * 1024) : Math.max(1, Math.round(bytes / 1024)));
}

/** How much the files weigh together, said after the last of them. */
const weighing = (files: AttachedFile[], total: AttachedFilesOptions['total']): HTMLElement | null =>
  total ? h('span', { class: 'attached-files__total', role: 'listitem' }, Small(Muted(total(files.reduce((sum, file) => sum + file.size, 0))))) : null;

/** The files attached to what is being written: a chip each, with what takes it away, and the button that attaches one more. */
export function AttachedFiles({ label, language, files = [], hint, total, removeLabel, onPick, onRemove }: AttachedFilesOptions): AttachedFilesHandle {
  const element = h('div', { class: 'attached-files', role: 'list', 'aria-label': label, hidden: true });
  const input = h('input', { type: 'file', multiple: true, hidden: true, tabindex: '-1' }) as HTMLInputElement;
  input.addEventListener('change', () => {
    onPick([...(input.files ?? [])]);
    input.value = '';
  });
  const button = Button(label, { variant: 'ghost', icon: 'paperclip', title: hint, onClick: () => input.click() });
  button.append(input);
  let shown: AttachedFile[] = [];
  const set = (next: AttachedFile[]): void => {
    shown = next;
    element.hidden = !next.length;
    const chip = (file: AttachedFile) => Chip(`${file.name} · ${sizeSaid(file.size, language)}`, { icon: 'paperclip', title: file.name, removeLabel: removeLabel(file.name), onRemove: () => onRemove(file) });
    element.replaceChildren(...next.map((file) => h('span', { role: 'listitem' }, chip(file))), weighing(next, total) ?? '');
  };
  set(files);
  return { element, button, set, count: () => shown.length };
}
