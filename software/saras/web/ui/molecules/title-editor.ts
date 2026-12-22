// A title that can be renamed in place: the heading, and beside it a pencil, on a wide screen only. The pencil, or a click on the
// heading, which is all a small screen has, puts a field in its place, with the title in it, then Save and Cancel; Enter saves, Escape
// cancels. Saved empty, the title is taken away and the one it stood for is shown again: the field says it.
import { Button, setBusy } from '../atoms/button.ts';
import { Input } from '../atoms/input.ts';
import { Heading } from '../atoms/text.ts';
import { WideOnly } from '../atoms/wide-only.ts';
import { h } from '../dom.ts';

export interface TitleEditorOptions {
  /** The title shown. */
  title: string;
  /** What the field starts with: the title given, or what it stands for. */
  value: string;
  /** What is shown when nothing is given: the field says it while it is empty. */
  instead: string;
  /** The words of the pencil, of Save and of Cancel. */
  labels: { rename: string; save: string; cancel: string };
  /** Keeps what was written: the field stays open while it is kept, and again if that fails. */
  onSave: (title: string) => Promise<void>;
}

/** The field in the place of the heading: Save keeps what it holds, Cancel or Escape puts the heading back. */
function editing(options: TitleEditorOptions, back: () => void): HTMLFormElement {
  const field = Input({ value: options.value, placeholder: options.instead, 'aria-label': options.labels.rename, maxlength: 200 });
  const save = Button(options.labels.save, { variant: 'primary', type: 'submit' });
  const form = h('form', { class: 'title-editor__form' }, field, h('span', { class: 'title-editor__actions' }, save, Button(options.labels.cancel, { onClick: back })));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    setBusy(save, true);
    options.onSave(field.value.trim()).catch(() => setBusy(save, false));
  });
  field.addEventListener('keydown', (event) => event.key === 'Escape' && (event.stopPropagation(), back()));
  requestAnimationFrame(() => (field.focus(), field.select()));
  return form;
}

/** A heading of the first level that a member may rename in place. */
export function TitleEditor(options: TitleEditorOptions): HTMLElement {
  const holder = h('div', { class: 'title-editor' });
  const shown = (): void => {
    const heading = Heading(1, options.title);
    heading.addEventListener('click', () => open());
    holder.classList.remove('title-editor--open');
    const pencil = Button(options.labels.rename, { variant: 'ghost', icon: 'pencil', iconOnly: true, onClick: () => open() });
    pencil.classList.add('title-editor__pencil');
    holder.replaceChildren(heading, WideOnly(pencil));
  };
  const open = (): void => (holder.classList.add('title-editor--open'), holder.replaceChildren(editing(options, shown)));
  shown();
  return holder;
}
