import { h } from '../dom.ts';
import type { Child } from '../dom.ts';

/** A form; the caller wires its submit event. */
export const Form = (...children: Child[]): HTMLFormElement => h('form', {}, children);

export const FormRow = (...fields: Child[]): HTMLDivElement => h('div', { class: 'form-row' }, fields);

export const Actions = (...children: Child[]): HTMLDivElement => h('div', { class: 'actions' }, children);

/** A part of a form under its title, read in order with the parts around it: the When, Only if and Then of a rule. */
export const FormSection = (title: string, ...children: Child[]): HTMLElement =>
  h('section', { class: 'form-section', 'aria-label': title }, h('h3', { class: 'form-section__title' }, title), children);
