import { ButtonLink } from '../atoms/button.ts';
import { Icon } from '../atoms/icon.ts';
import type { IconName } from '../atoms/icon.ts';
import { Heading } from '../atoms/text.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface PageHeaderOptions {
  title: string;
  /** What the page is for, in a sentence or two. */
  intro?: Child;
  /** What explains the page to who asks: a HelpButton, after the title. */
  help?: Child;
  /** The way back: the pages above this one, as label and address. */
  crumbs?: { label: string; href: string }[];
  /** On a small screen, which has no room for the crumbs nor a menu beside the page: the arrow in front of the title, and where it leads. The last crumb, by default. */
  back?: { label: string; href: string };
}

/** The title, with the arrow back in front of it, which a small screen alone shows, and its help after it. */
const titled = (title: string, back?: { label: string; href: string }, help?: Child): Child =>
  (back || help ? h('div', { class: 'page-head__title' }, back && h('span', { class: 'page-head__back' }, ButtonLink(back.label, { href: back.href, variant: 'ghost', icon: 'chevron-left', iconOnly: true })), Heading(1, title), help) : Heading(1, title));

/** Top of a page: where one is, what it is for, and what can be done there. */
export function PageHeader(head: string | PageHeaderOptions, ...actions: Child[]): HTMLDivElement {
  const { title, intro, help, crumbs = [], back = crumbs.at(-1) } = typeof head === 'string' ? { title: head } : head;
  return h('div', { class: 'page-head' },
    h('div', { class: 'page-head__text' },
      crumbs.length > 0 && h('nav', { class: 'crumbs' }, crumbs.map((c) => [h('a', { href: c.href }, c.label), Icon('chevron-right', { size: 'small' })]), h('span', {}, title)),
      titled(title, back, help),
      intro && h('p', { class: 'page-head__intro' }, intro),
    ),
    h('div', { class: 'page-head__actions' }, actions),
  );
}

export interface PageSectionOptions {
  title: string;
  /** Where what the section lists acts, in a few words above its title: what tells two sections of one page apart. */
  where?: string;
  icon?: IconName;
  /** What the section is for, in a sentence. */
  intro?: Child;
  /** Whether the title is shown; not where a tab above says it already, and it then only names the section. */
  titled?: boolean;
}

/** A part of a page under its own title: where it acts, what it is for, what can be done there, then what it holds. */
export function PageSection({ title, where, icon, intro, titled = true }: PageSectionOptions, action: Child, ...children: Child[]): HTMLElement {
  return h('section', { class: 'page-section', 'aria-label': title },
    h('div', { class: 'page-section__head' },
      icon && h('div', { class: 'page-section__icon' }, Icon(icon)),
      h('div', { class: 'page-section__text' }, where && h('div', { class: 'page-section__where' }, where), titled && Heading(2, title), intro && h('p', { class: 'page-section__intro' }, intro)),
      h('div', { class: 'page-section__actions' }, action),
    ),
    children);
}
