import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface CheckOption {
  value: string;
  /** What it says: words, or words with parts of them told apart. */
  label: Child;
  checked?: boolean;
  /** Cannot be ticked here: shown, so that what is offered elsewhere is known, and greyed. */
  disabled?: boolean;
}

export interface CheckGroupHandle {
  element: HTMLFieldSetElement;
  /** The values ticked, in the order of the options. */
  values(): string[];
}

/**
 * Several among a few: none ticked means "any". Stacked, the options are one below the other: sentences, rather than words.
 * As toggles, each option is a switch: something that is on or off from now on, rather than an answer.
 * As tiles, each option is a box to press, tinted once ticked: an answer, rather than a field. Untitled, the legend is read aloud only.
 */
export function CheckGroup({ legend, name, options, hint, stacked, tiles, toggles, untitled }: { legend: string; name: string; options: CheckOption[]; hint?: string; stacked?: boolean; tiles?: boolean; toggles?: boolean; untitled?: boolean }): CheckGroupHandle {
  const boxes = options.map((o) => h('input', { class: toggles ? 'toggle' : 'checkbox', type: 'checkbox', role: toggles ? 'switch' : null, name, value: o.value, checked: o.checked, disabled: o.disabled }));
  const element = h('fieldset', { class: cx('check-group', stacked && 'check-group--stacked', tiles && 'check-group--tiles', untitled && 'check-group--untitled') },
    h('legend', { class: 'check-group__legend' }, legend),
    h('div', { class: 'check-group__list' }, options.map((o, i) => h('label', { class: 'check-group__option' }, boxes[i], h('span', {}, o.label)))),
    hint && h('p', { class: 'check-group__hint' }, hint),
  );
  return { element, values: () => boxes.filter((box) => box.checked).map((box) => box.value) };
}
