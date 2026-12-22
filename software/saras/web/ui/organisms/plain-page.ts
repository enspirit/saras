import { BrandMark } from '../atoms/brand-mark.ts';
import { Heading } from '../atoms/text.ts';
import type { Brand } from '../brand.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface PlainPageOptions {
  brand: Brand;
  /** At the end of the line of the brand: the way out. */
  tools?: Child;
  /** Where one is on the path, above the card. */
  steps?: Child;
  /** What is asked, as one would ask it aloud. */
  title: string;
  intro?: Child;
  /** For what is shown rather than asked: a board, its settings beside their names. */
  wide?: boolean;
  /** The notice of the page, at the foot of what it shows. */
  notice?: Child;
}

/**
 * A page before the application: the brand on a line above, and on the ground one card, centred, that asks one thing: where
 * one is, what is asked, what answers it, and the way on. No menu: nothing leads elsewhere yet.
 */
export const PlainPage = ({ brand, tools, steps, title, intro, wide, notice }: PlainPageOptions, ...children: Child[]): HTMLDivElement =>
  h('div', { class: cx('plain', wide && 'plain--wide') },
    h('header', { class: 'plain__head' }, BrandMark(brand), h('div', { class: 'plain__tools' }, tools)),
    h('main', { class: 'plain__main' },
      h('div', { class: 'plain__inner' }, steps,
        h('div', { class: 'plain__card' }, h('div', { class: 'plain__asked' }, Heading(1, title), intro && h('p', { class: 'plain__intro' }, intro)), children)),
      notice),
  );
