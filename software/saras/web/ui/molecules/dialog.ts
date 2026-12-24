import { Button, setBusy } from '../atoms/button.ts';
import { Input } from '../atoms/input.ts';
import { Notice } from '../atoms/notice.ts';
import { Heading } from '../atoms/text.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface DialogOptions {
  /** The question, in a few words. */
  title?: string;
  /** What will happen, in a sentence. */
  text?: Child;
  confirmLabel: string;
  cancelLabel: string;
  /** The action destroys something: its button says so, and Cancel is the default. */
  danger?: boolean;
}

/** What a dialog may ask for besides a yes or a no: one value, under its label. */
interface DialogField {
  label: string;
  input: HTMLInputElement;
}

/** The dialog itself: the question, the field when there is one, and the two answers. */
function DialogBox({ title, text }: DialogOptions, field: DialogField | undefined, cancel: HTMLButtonElement, confirm: HTMLButtonElement): HTMLDialogElement {
  return h('dialog', { class: 'dialog' },
    h('form', { method: 'dialog' },
      h('div', { class: 'dialog__body' },
        title ? Heading(2, title) : null,
        text && h('div', { class: 'dialog__text' }, text),
        field && h('label', { class: 'dialog__field field__label' }, field.label, field.input),
      ),
      h('div', { class: 'dialog__actions' }, cancel, confirm),
    ),
  );
}

/** Opens a modal dialog and resolves with what was typed in `field` (or '' without one), or null when dismissed. */
function openDialog(options: DialogOptions, field?: DialogField): Promise<string | null> {
  const { confirmLabel, cancelLabel, danger = false } = options;
  const confirm = Button(confirmLabel, { variant: danger ? 'destructive' : 'primary', type: 'submit' });
  confirm.value = 'confirm';
  const cancel = Button(cancelLabel, { onClick: () => dialog.close() });
  const dialog = DialogBox(options, field, cancel, confirm);
  const answer = new Promise<string | null>((resolve) => dialog.addEventListener('close', () => {
    dialog.remove();
    resolve(dialog.returnValue === 'confirm' ? (field?.input.value ?? '') : null);
  }));
  document.body.append(dialog);
  dialog.showModal();
  (field?.input ?? (danger ? cancel : confirm)).focus();
  return answer;
}

/** Asks for a confirmation before an action. Resolves to true when confirmed; Escape cancels. */
export const confirmDialog = async (options: DialogOptions): Promise<boolean> => (await openDialog(options)) !== null;

/** Asks for one value. Resolves to it, or to null when dismissed. */
export function promptDialog({ label, value = '', ...options }: DialogOptions & { label: string; value?: string }): Promise<string | null> {
  return openDialog(options, { label, input: Input({ value, required: true }) });
}

/** What a dialog that holds a form is given: its fields, and what is done with them, which answers what failed, or nothing once done. */
export interface FormDialogOptions extends Pick<DialogOptions, 'title' | 'confirmLabel' | 'cancelLabel'> {
  fields: Child;
  /** Wider than a form is: for lines that hold two controls side by side. */
  wide?: boolean;
  submit: () => Promise<string | null>;
}

/** Runs what is done with the form, its button busy meanwhile: once done the dialog closes; what failed is said above the answers. */
const submitting = (dialog: HTMLDialogElement, confirm: HTMLButtonElement, failed: HTMLElement, submit: () => Promise<string | null>) => async (event: Event): Promise<void> => {
  event.preventDefault();
  setBusy(confirm, true);
  const said = await submit();
  setBusy(confirm, false);
  if (said === null) dialog.close('done');
  else failed.replaceChildren(Notice('danger', said));
};

/** Opens a modal dialog that holds a form, wider than a question: a lot is asked in it. Resolves to whether what it does was done; Escape cancels. */
export function formDialog({ title, confirmLabel, cancelLabel, fields, wide = false, submit }: FormDialogOptions): Promise<boolean> {
  const confirm = Button(confirmLabel, { variant: 'primary', type: 'submit' });
  const cancel = Button(cancelLabel, { onClick: () => dialog.close() });
  const failed = h('div', { class: 'dialog__failed', 'aria-live': 'polite' });
  const form = h('form', {}, h('div', { class: 'dialog__body' }, title ? Heading(2, title) : null, fields, failed), h('div', { class: 'dialog__actions' }, cancel, confirm));
  const dialog = h('dialog', { class: cx('dialog', 'dialog--form', wide && 'dialog--wide') }, form);
  form.addEventListener('submit', submitting(dialog, confirm, failed, submit));
  const answer = new Promise<boolean>((resolve) => dialog.addEventListener('close', () => (dialog.remove(), resolve(dialog.returnValue === 'done'))));
  document.body.append(dialog);
  dialog.showModal();
  return answer;
}

/** What a dialog that only tells is given: what it says, what closes it, and, before that, what else it leads to: each closes it first. `wide`, for what is long to read. */
export interface InfoDialogOptions {
  title: string;
  text: Child;
  closeLabel: string;
  leadsTo?: { label: string; onClick: () => void }[];
  wide?: boolean;
}

/** Opens a modal dialog that only tells: what it says, and a button that closes it, as Escape does. */
export function infoDialog({ title, text, closeLabel, leadsTo = [], wide = false }: InfoDialogOptions): Promise<void> {
  const others = leadsTo.map(({ label, onClick }) => Button(label, { onClick: () => (dialog.close(), onClick()) }));
  const close = Button(closeLabel, { variant: 'primary', type: 'submit' });
  const dialog = h('dialog', { class: cx('dialog', wide && 'dialog--form') }, h('form', { method: 'dialog' }, h('div', { class: 'dialog__body' }, Heading(2, title), h('div', { class: 'dialog__text' }, text)), h('div', { class: 'dialog__actions' }, others, close)));
  const closed = new Promise<void>((resolve) => dialog.addEventListener('close', () => (dialog.remove(), resolve())));
  document.body.append(dialog);
  dialog.showModal();
  close.focus();
  return closed;
}
