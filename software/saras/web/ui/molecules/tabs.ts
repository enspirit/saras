import { Select } from '../atoms/input.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';

type Tab = { label: string; href: string; current?: boolean };

/** The same parts as one list to pick from, named `picker`: what a small screen shows in their place, where their names are long. */
function Picker(items: Tab[], picker: string): HTMLSelectElement {
  const select = Select(items.map((item) => ({ value: item.href, label: item.label, selected: item.current })), { 'aria-label': picker });
  select.classList.add('tabs__picker');
  select.addEventListener('change', () => { location.hash = select.value.replace(/^#/, ''); });
  return select;
}

/**
 * The parts of one page, each with its own address; with `picker`, its name, a list to pick them from on a small screen; `end`,
 * what acts on the part shown, at the end of their line (under them, on a small screen).
 */
export const Tabs = (items: Tab[], { picker, end }: { picker?: string; end?: Child } = {}): HTMLElement =>
  h('nav', { class: picker ? 'tabs tabs--picker' : 'tabs' }, picker && Picker(items, picker),
    items.map((item) => h('a', { class: 'tabs__tab', href: item.href, 'aria-current': item.current ? 'page' : null }, item.label)),
    end && h('div', { class: 'tabs__end' }, end));
