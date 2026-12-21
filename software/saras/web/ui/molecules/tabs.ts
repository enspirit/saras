import { h } from '../dom.ts';

/** The parts of one page, each with its own address; with `lead`, the words each name finishes, said once before them. */
export const Tabs = (items: { label: string; href: string; current?: boolean }[], lead?: string): HTMLElement =>
  h('nav', { class: 'tabs' }, lead && h('span', { class: 'tabs__lead' }, lead),
    items.map((item) => h('a', { class: 'tabs__tab', href: item.href, 'aria-current': item.current ? 'page' : null }, item.label)));
