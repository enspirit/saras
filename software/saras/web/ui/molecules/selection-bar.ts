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
  /** What can be done to them: glyphs, as those of the head whose place it takes. */
  actions: Child;
  /** Under it, while there is one: the way to select more than what is shown. */
  offer?: Child;
  clearLabel: string;
  onClear: () => void;
}

/** In the place of the head of a list some of whose items are ticked: a box that ticks them all or none, how many are, where the title was; what can be done to them, where its glyphs were; and the way out. */
export function SelectionBar({ ticked, toggleLabel, onToggle, label, actions, offer, clearLabel, onClear }: SelectionBarOptions): HTMLDivElement {
  const box = h('input', { class: 'checkbox', type: 'checkbox', checked: ticked === 'all', 'aria-label': toggleLabel, onchange: onToggle });
  box.indeterminate = ticked === 'some';
  return h('div', { class: 'selection-bar', role: 'toolbar', 'aria-label': toggleLabel },
    h('div', { class: 'selection-bar__line' },
      box,
      h('span', { class: 'selection-bar__label' }, label),
      h('span', { class: 'selection-bar__actions' }, actions, ClearButton(clearLabel, onClear, { size: 'medium' })),
    ),
    offer && h('div', { class: 'selection-bar__offer' }, offer),
  );
}
