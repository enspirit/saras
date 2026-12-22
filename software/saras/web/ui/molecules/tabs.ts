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

/** Once on screen, the line scrolled so that the tab shown is in view, where the tabs do not all hold on it: the page itself does not move. */
function showCurrent(nav: HTMLElement): void {
  requestAnimationFrame(() => {
    const current = nav.querySelector<HTMLElement>('.tabs__tab[aria-current="page"]');
    if (current && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = current.offsetLeft - nav.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
  });
}

/**
 * The parts of one page, each with its own address; with `picker`, its name, a list to pick them from on a small screen; `end`,
 * what acts on the part shown, at the end of their line (under them, on a small screen). Without a picker, on a small screen, one
 * line that scrolls sideways, the tab shown in view.
 */
export function Tabs(items: Tab[], { picker, end }: { picker?: string; end?: Child } = {}): HTMLElement {
  const nav = h('nav', { class: picker ? 'tabs tabs--picker' : 'tabs' }, picker && Picker(items, picker),
    items.map((item) => h('a', { class: 'tabs__tab', href: item.href, 'aria-current': item.current ? 'page' : null }, item.label)),
    end && h('div', { class: 'tabs__end' }, end));
  showCurrent(nav);
  return nav;
}
