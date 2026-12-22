// What a line of recipients offers under the place an address is typed: the known addresses that hold what is typed, the first
// one ready. The arrows move through them, Enter or Tab takes the one ready, a click takes any, Escape puts them away; a comma
// keeps what was typed as it is. They open in the top layer, where no panel cuts them, under the line they complete.
import { cx, h } from '../dom.ts';

/** An address offered, and the name it was last met with: none when it never came with one. */
export interface KnownAddress {
  name: string;
  address: string;
}

/** Finds the known addresses that hold what is typed. */
export type FindAddresses = (typed: string) => Promise<KnownAddress[]>;

/** How long typing pauses before the addresses are asked for: one request per word, not per letter. */
const PAUSE = 150;
let made = 0;

/** The addresses offered under a line, and the one ready to be taken. */
interface Offer {
  line: HTMLElement;
  input: HTMLInputElement;
  list: HTMLDivElement;
  offered: KnownAddress[];
  ready: number;
  take: (address: string) => void;
}

/** What is being typed: the end of the field, after the last separator. */
const beingTyped = (input: HTMLInputElement): string => input.value.split(/[,;\s]+/).pop()?.trim() ?? '';

/** One row: the name, and the address after it, quieter; the address alone when no name was met with it. A press keeps the member in the field. */
const row = ({ name, address }: KnownAddress, id: string, ready: boolean, take: () => void): HTMLButtonElement =>
  h('button', {
    class: cx('menu__item', 'address-suggestions__item', ready && 'address-suggestions__item--ready'), type: 'button', role: 'option', tabindex: -1, id,
    'aria-selected': String(ready), onpointerdown: (event: Event) => event.preventDefault(), onclick: take,
  }, h('span', { class: 'address-suggestions__name' }, name || address), name && h('span', { class: 'menu__hint' }, address));

/** Opens the list in the top layer, anchored to its line; where a browser has no anchor positioning, under it by the numbers. */
function open({ line, list }: Offer): void {
  const anchor = `--${list.id}`;
  line.style.setProperty('anchor-name', anchor);
  list.style.setProperty('position-anchor', anchor);
  document.body.append(list);
  list.showPopover();
  if (CSS.supports('position-area', 'bottom')) return;
  const { left, bottom } = line.getBoundingClientRect();
  Object.assign(list.style, { left: `${left}px`, top: `${bottom}px` });
}

/** Puts the list away, offering nothing. */
function close(offer: Offer): void {
  offer.offered = [];
  if (offer.list.isConnected) (offer.list.hidePopover(), offer.list.remove());
  offer.input.setAttribute('aria-expanded', 'false');
  offer.input.removeAttribute('aria-activedescendant');
}

/** Shows what is offered, the one ready marked; nothing offered, the list goes away. */
function show(offer: Offer): void {
  const { list, input, offered, ready } = offer;
  if (!offered.length) return close(offer);
  list.replaceChildren(h('div', { class: 'menu__rows' }, offered.map((a, at) => row(a, `${list.id}-${at}`, at === ready, () => offer.take(a.address)))));
  if (!list.isConnected) open(offer);
  input.setAttribute('aria-expanded', 'true');
  input.setAttribute('aria-activedescendant', `${list.id}-${ready}`);
}

/** What a key does while addresses are offered: answered here, it goes no further; else it goes on to the field. */
function answerKey(event: KeyboardEvent, offer: Offer): void {
  const ready = offer.offered[offer.ready];
  if (!ready) return;
  const move = (by: number): void => ((offer.ready = (offer.ready + by + offer.offered.length) % offer.offered.length), show(offer));
  const answers: Record<string, () => void> = { ArrowDown: () => move(1), ArrowUp: () => move(-1), Escape: () => close(offer), Enter: () => offer.take(ready.address), Tab: () => offer.take(ready.address) };
  const answer = answers[event.key];
  if (!answer) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  answer();
}

/** Makes the place to type a combobox, whose list is the one given. */
function describe(input: HTMLInputElement, list: HTMLDivElement): void {
  input.autocomplete = 'off';
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-controls', list.id);
}

/** The same search, as the field asks it: what was typed once is not asked again while the field lives, as a member corrects a letter. */
function remembering(find: FindAddresses): FindAddresses {
  const found = new Map<string, Promise<KnownAddress[]>>();
  return (typed) => {
    const key = typed.toLowerCase();
    if (!found.has(key)) found.set(key, find(typed).catch((): KnownAddress[] => (found.delete(key), [])));
    return found.get(key)!;
  };
}

/** Asks for the addresses once typing pauses; an answer that comes after more was typed is not shown, nor is what is taken already. */
function askWhileTyping(offer: Offer, findOnce: FindAddresses, taken: () => string[]): void {
  const find = remembering(findOnce);
  let asked = 0;
  let pause: ReturnType<typeof setTimeout> | undefined;
  const ask = async (typed: string, turn: number): Promise<void> => {
    const found = await find(typed);
    const already = new Set(taken().map((a) => a.toLowerCase()));
    if (turn !== asked) return;
    Object.assign(offer, { offered: found.filter((a) => !already.has(a.address.toLowerCase())), ready: 0 });
    show(offer);
  };
  offer.input.addEventListener('input', () => {
    clearTimeout(pause);
    const typed = beingTyped(offer.input);
    const turn = (asked += 1);
    if (!typed) return close(offer);
    pause = setTimeout(() => void ask(typed, turn), PAUSE);
  });
  offer.input.addEventListener('blur', () => ((asked += 1), clearTimeout(pause), close(offer)));
}

/**
 * Wires the offer to the place to type of a line: what is taken already is not offered again, and `take` is told the address
 * taken. To wire before anything else listens to the keys of the field: a key the offer answers goes no further.
 */
export function wireSuggestions(line: HTMLElement, input: HTMLInputElement, find: FindAddresses, taken: () => string[], take: (address: string) => void): void {
  const list = h('div', { class: 'menu address-suggestions', role: 'listbox', id: `address-suggestions-${(made += 1)}`, popover: 'manual' });
  const offer: Offer = { line, input, list, offered: [], ready: 0, take: (address) => (close(offer), take(address)) };
  describe(input, list);
  askWhileTyping(offer, find, taken);
  input.addEventListener('keydown', (event) => answerKey(event, offer));
}
