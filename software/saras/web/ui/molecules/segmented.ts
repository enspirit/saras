import { cx, h } from '../dom.ts';

export interface SegmentedOption {
  value: string;
  label: string;
  /** The language of the label, when it is one. */
  lang?: string;
  /** Offered, but nothing to choose: it keeps its place, so that nothing moves when it comes back. */
  disabled?: boolean;
}

export interface SegmentedHandle {
  element: HTMLDivElement;
  /** Presses the option of that value and no other; none of them when no option has it. */
  press(value: string): void;
}

/** A few choices side by side whose pressed one changes while they stand: the one chosen keeps the keyboard. */
export function SegmentedChoice(options: SegmentedOption[], { label, small = false, onChoose }: { label?: string; small?: boolean; onChoose: (value: string) => void }): SegmentedHandle {
  const buttons = options.map((o) => h('button', { type: 'button', class: 'segmented__option', 'aria-pressed': 'false', lang: o.lang, disabled: o.disabled ?? false, onclick: () => onChoose(o.value) }, o.label));
  const press = (value: string): void => options.forEach((o, place) => buttons[place]!.setAttribute('aria-pressed', String(o.value === value)));
  return { element: h('div', { class: cx('segmented', small && 'segmented--small'), role: 'group', 'aria-label': label }, buttons), press };
}

/** A few choices side by side, the current one pressed (aria-pressed): a language, a view. */
export function Segmented(options: SegmentedOption[], { current, label, small, onChoose }: { current: string; label: string; small?: boolean; onChoose: (value: string) => void }): HTMLDivElement {
  const choice = SegmentedChoice(options, { label, small, onChoose });
  choice.press(current);
  return choice.element;
}
