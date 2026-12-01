import { BrandMark } from '../atoms/brand-mark.ts';
import { Icon } from '../atoms/icon.ts';
import type { IconName } from '../atoms/icon.ts';
import { Heading, SrOnly } from '../atoms/text.ts';
import type { Brand } from '../brand.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface AuthPanelOptions {
  brand: Brand;
  /** What the product is, in one sentence: the headline of the brand's side. */
  tagline: string;
  /** What the installation guarantees, shown under the tagline. */
  points?: { icon: IconName; title?: string; text: string }[];
  /** Title of the form: what the visitor is about to do. */
  title: string;
  intro?: Child;
  /** A control above the form, e.g. the language. */
  tools?: Child;
  /** Under the form: the way to the other form. */
  foot?: Child;
}

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The credit, with each of its links (by the text they are on) opened in another tab. */
export function creditWithLinks(credit: string, links: Record<string, string>): Child[] {
  const names = Object.keys(links);
  if (names.length === 0) return [credit];
  // split with a capturing group keeps the matches, so that each is either a link or plain text.
  return credit.split(new RegExp(`(${names.map(escapeRegExp).join('|')})`)).map((part) => (links[part]
    ? h('a', { href: links[part], target: '_blank', rel: 'noopener noreferrer' }, part)
    : part));
}

/** A word that turns: the words of {a|b|c} roll up in turn, each one leaving as the next comes in. */
const TURNING = /\{([^{}|]+(?:\|[^{}|]+)+)\}/;
const TURN_EVERY_MS = 2600;

/** Rolls the words of one rotator in turn, until it leaves the page. Still, on the first word, when the visitor asks for less motion. */
function rollWords(words: HTMLElement[]): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let current = 0;
  const timer = setInterval(() => {
    if (!words[0]?.isConnected) return clearInterval(timer);
    const next = (current + 1) % words.length;
    words.forEach((word, i) => { word.dataset.state = i === next ? 'current' : i === current ? 'leaving' : ''; });
    current = next;
  }, TURN_EVERY_MS);
}

/** A rotator: its words stacked in one cell, so the line keeps the width of the longest. Read aloud once, as its first word. */
function rotator(list: string[]): Child {
  const words = list.map((word, i) => h('span', { class: 'auth__word', 'data-state': i === 0 ? 'current' : '' }, word));
  const longest = list.reduce((a, b) => (b.length > a.length ? b : a), '');
  rollWords(words);
  return [h('span', { class: 'auth__rotator', 'aria-hidden': 'true' }, words, h('span', { class: 'auth__sizer' }, longest)), SrOnly(list[0] ?? '')];
}

/** A line break of the tagline is a green rule between the two lines. */
const lines = (text: string): Child[] => text.split('\n').flatMap((line, i) => (i === 0 ? [line] : [h('span', { class: 'auth__rule', 'aria-hidden': 'true' }), line]));

/** The tagline, where {a|b|c} is a word that turns. The text around it is kept as written; a new line is a rule. */
export function taglineWithWords(tagline: string): Child[] {
  return tagline.split(TURNING).flatMap((part, i) => (i % 2 === 1 ? [rotator(part.split('|'))] : lines(part)));
}

/** Signing in, signing up, accepting an invitation: the brand on one side, the form on the other. */
export function AuthPanel({ brand, tagline, points = [], title, intro, tools, foot }: AuthPanelOptions, ...children: Child[]): HTMLDivElement {
  return h('div', { class: 'auth' },
    h('aside', { class: 'auth__brand' },
      h('div', { class: 'auth__mark' }, BrandMark(brand, { onDark: true }), brand.byline && h('span', { class: 'auth__byline' }, brand.byline)),
      h('div', { class: 'auth__pitch' },
        h('p', { class: 'auth__tagline' }, taglineWithWords(tagline)),
        points.length > 0 && h('ul', { class: 'auth__points' }, points.map((p) => h('li', { class: 'auth__point' }, Icon(p.icon, { size: 'large' }), h('span', {}, p.title && h('span', { class: 'auth__point-title' }, p.title), p.text)))),
      ),
    ),
    h('main', { class: 'auth__main' },
      h('div', { class: 'auth__tools' }, tools),
      h('div', { class: 'auth__panel' }, Heading(1, title), intro && h('p', { class: 'auth__intro' }, intro), children, foot && h('p', { class: 'auth__foot' }, foot)),
      brand.credit && h('p', { class: 'auth__credit' }, creditWithLinks(brand.credit, brand.creditLinks)),
    ),
  );
}
