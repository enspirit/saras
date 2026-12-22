import { Button } from '../atoms/button.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface NavTipOptions {
  title: string;
  text: string;
  /** The name of its ×, and what closing it does. */
  closeLabel: string;
  onClose: () => void;
}

/** A tip at the foot of the menu, for who just arrived: what it says, what it offers under it, and a × that sends it away for good. */
export function NavTip({ title, text, closeLabel, onClose }: NavTipOptions, ...actions: Child[]): HTMLElement {
  const close = Button(closeLabel, { variant: 'ghost', size: 'small', icon: 'x', iconOnly: true, onClick: onClose });
  return h('aside', { class: 'nav-tip' }, h('div', { class: 'nav-tip__head' }, h('strong', { class: 'nav-tip__title' }, title), close), h('p', { class: 'nav-tip__text' }, text), h('div', { class: 'nav-tip__actions' }, actions));
}
