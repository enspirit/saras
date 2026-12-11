import { ClearButton } from '../atoms/button.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';

/** How much of a list is ticked: every email shown, some of them, or none. */
export type Ticked = 'all' | 'some' | 'none';

export interface SelectionBarOptions {
  ticked: Ticked;
  /** What the box at its start does, said to who cannot see it. */
  toggleLabel: string;
  onToggle: () => void;
  /** How many are selected, in words. */
  label: Child;
  actions: Child;
  clearLabel: string;
  onClear: () => void;
}

/** Above a list some of whose items are ticked: a box that ticks them all or none, how many are, what can be done to them, and the way out. */
export function SelectionBar({ ticked, toggleLabel, onToggle, label, actions, clearLabel, onClear }: SelectionBarOptions): HTMLDivElement {
  const box = h('input', { class: 'checkbox', type: 'checkbox', checked: ticked === 'all', 'aria-label': toggleLabel, onchange: onToggle });
  box.indeterminate = ticked === 'some';
  return h('div', { class: 'selection-bar', role: 'toolbar', 'aria-label': toggleLabel },
    box,
    h('span', { class: 'selection-bar__label' }, label),
    ClearButton(clearLabel, onClear),
    h('span', { class: 'selection-bar__actions' }, actions),
  );
}
