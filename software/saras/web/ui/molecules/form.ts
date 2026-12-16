import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

/** A form; the caller wires its submit event. */
export const Form = (...children: Child[]): HTMLFormElement => h('form', {}, children);

export const FormRow = (...fields: Child[]): HTMLDivElement => h('div', { class: 'form-row' }, fields);

export const Actions = (...children: Child[]): HTMLDivElement => h('div', { class: 'actions' }, children);

/** A part of a form under its title, read in order with the parts around it: the When, Only if and Then of a rule. */
export const FormSection = (title: string, ...children: Child[]): HTMLElement =>
  h('section', { class: 'form-section', 'aria-label': title }, h('h3', { class: 'form-section__title' }, title), children);

/**
 * A line of a form whose name is beside its control, and not above: every such line has the same three columns, the name, the
 * control and what ends the line (the button that takes it away), so that lines under one another align whatever they hold.
 * `end` given as null keeps the place of the third column empty.
 */
export function FormLine(label: string, control: Child, { end, hint }: { end?: Child | null; hint?: Child } = {}): HTMLDivElement {
  return h('div', { class: cx('form-line', end !== undefined && 'form-line--ended'), role: 'group', 'aria-label': label },
    h('span', { class: 'form-line__label' }, label), h('div', { class: 'form-line__control' }, control), end,
    hint && h('p', { class: 'form-line__hint' }, hint));
}

/** Lines of a form under one another, at one distance. */
export const FormLines = (...lines: Child[]): HTMLDivElement => h('div', { class: 'form-lines' }, lines);
