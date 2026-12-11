import { h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface FilterBarOptions {
  /** What the bar filters, for who does not see it. */
  label: string;
  /** The choices that filter: lists to choose from, a few choices side by side. */
  controls: Child;
  /** At its end, what is done with what is filtered: clearing it, keeping it. */
  actions?: Child;
}

/** A row of quick filters over what they filter: the choices first, compact; what is done with them at the end. It wraps where room is short. */
export const FilterBar = ({ label, controls, actions }: FilterBarOptions): HTMLDivElement =>
  h('div', { class: 'filter-bar', role: 'group', 'aria-label': label }, h('div', { class: 'filter-bar__controls' }, controls), h('div', { class: 'filter-bar__actions' }, actions));
