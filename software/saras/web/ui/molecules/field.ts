import { Icon } from '../atoms/icon.ts';
import { Checkbox } from '../atoms/input.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

/** 'fill' (default) | 'narrow' (ports, short selects) | 'fit' (a button in a form row) */
export type FieldSize = 'fill' | 'narrow' | 'fit';

let groups = 0;

/** What names a control. A `<label>` hands a press on it to the first button it holds: a control made of several is named as a group instead. */
function Labelled(label: string, control: Child, group: boolean): HTMLElement {
  if (!group) return h('label', { class: 'field__label' }, label, control);
  const id = `field-group-${(groups += 1)}`;
  return h('div', { class: 'field__label', role: 'group', 'aria-labelledby': id }, h('span', { id }, label), control);
}

/**
 * A labelled control with an optional hint. Without a label, the control alone keeps the field's
 * rhythm. An `error` takes the place of the hint, next to the control it is about. A control of
 * several buttons is a `group`: a press on its name, or between its buttons, is none of theirs.
 */
export function Field(label: string | null, control: Child, { hint, error, size = 'fill', group = false }: { hint?: Child; error?: string; size?: FieldSize; group?: boolean } = {}): HTMLDivElement {
  if (error && control instanceof Element) control.setAttribute('aria-invalid', 'true');
  return h('div', { class: cx('field', size !== 'fill' && `field--${size}`) },
    label ? Labelled(label, control, group) : control,
    error ? h('p', { class: 'field__error', role: 'alert' }, Icon('circle-alert', { size: 'small' }), error) : hint && h('p', { class: 'field__hint' }, hint),
  );
}

/** A checkbox or a toggle with its label on the same line, and an optional hint under them. Pass your own Checkbox or Toggle to keep a handle on it. */
export function CheckField(label: string, checkbox: HTMLInputElement = Checkbox(), { size = 'fill', hint }: { size?: FieldSize; hint?: Child } = {}): HTMLDivElement {
  return h('div', { class: cx('field', 'field--check', size !== 'fill' && `field--${size}`) }, h('label', { class: 'field__label' }, checkbox, label), hint && h('p', { class: 'field__hint' }, hint));
}

/** Gives any node (a notice, a paragraph) the vertical rhythm of a field. */
export const Block = <T extends Element>(node: T): T => {
  node.classList.add('block');
  return node;
};
