import { cx, h } from '../dom.ts';
import type { Attrs } from '../dom.ts';

/** What a field is filled with when it signs someone in: a password manager may offer it. */
const CREDENTIALS = new Set(['username', 'current-password', 'new-password', 'one-time-code']);

/** What tells password managers (1Password, LastPass, Bitwarden, Dashlane) and the browser to leave a field alone. */
export const NOT_A_CREDENTIAL: Attrs = { autocomplete: 'off', 'data-1p-ignore': true, 'data-lpignore': 'true', 'data-bwignore': true, 'data-form-type': 'other' };

/** A field a password manager may fill: a password, or what signs in beside it. */
const isCredential = (attrs: Attrs): boolean => attrs.type === 'password' || CREDENTIALS.has(String(attrs.autocomplete ?? ''));

/** Any native input attribute is accepted: type, value, placeholder, required, autocomplete… A field that is no credential is left alone by password managers. */
export function Input(attrs: Attrs = {}): HTMLInputElement {
  return h('input', { type: 'text', ...(isCredential(attrs) ? {} : NOT_A_CREDENTIAL), ...attrs, class: 'input' });
}

export interface SelectOption {
  value: string | number;
  label: string;
  selected?: boolean;
}

export function Select(options: SelectOption[], attrs: Attrs = {}): HTMLSelectElement {
  return h('select', { ...NOT_A_CREDENTIAL, ...attrs, class: 'input' }, options.map((o) => h('option', { value: o.value, selected: o.selected }, o.label)));
}

/** @param tall a writing surface rather than a short note */
export function Textarea({ value = '', tall = false, ...attrs }: Attrs & { value?: string; tall?: boolean } = {}): HTMLTextAreaElement {
  const el = h('textarea', { ...NOT_A_CREDENTIAL, ...attrs, class: cx('input', tall && 'input--tall') });
  el.value = value;
  return el;
}

/**
 * A line of text that wraps where it is long, so that it is read whole: a subject on a phone. It grows with what it holds, Enter
 * submits its form as a line does, and what is pasted on several lines is kept on one.
 */
export function TextLine({ value = '', ...attrs }: Attrs & { value?: string } = {}): HTMLTextAreaElement {
  const el = h('textarea', { ...NOT_A_CREDENTIAL, rows: 1, ...attrs, class: 'input input--line' });
  el.value = value;
  el.addEventListener('keydown', (event) => event.key === 'Enter' && (event.preventDefault(), el.form?.requestSubmit()));
  el.addEventListener('input', () => el.value.includes('\n') && (el.value = el.value.replace(/\s*\n\s*/g, ' ')));
  return el;
}

export function Checkbox(attrs: Attrs = {}): HTMLInputElement {
  return h('input', { ...attrs, type: 'checkbox', class: 'checkbox' });
}

/** A setting that is on or off, drawn as a switch: a checkbox to the form, a switch to whoever reads the page aloud. */
export function Toggle(attrs: Attrs = {}): HTMLInputElement {
  return h('input', { ...attrs, type: 'checkbox', role: 'switch', class: 'toggle' });
}
