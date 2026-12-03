import { h } from '../dom.ts';

export interface SegmentedOption {
  value: string;
  label: string;
  /** The language of the label, when it is one. */
  lang?: string;
}

/** A few choices side by side, the current one pressed (aria-pressed): a language, a view. */
export function Segmented(options: SegmentedOption[], { current, label, onChoose }: { current: string; label: string; onChoose: (value: string) => void }): HTMLDivElement {
  return h('div', { class: 'segmented', role: 'group', 'aria-label': label },
    options.map((o) => h('button', {
      type: 'button',
      class: 'segmented__option',
      'aria-pressed': String(o.value === current),
      lang: o.lang,
      onclick: () => onChoose(o.value),
    }, o.label)),
  );
}
