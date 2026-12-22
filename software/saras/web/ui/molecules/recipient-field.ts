import { NOT_A_CREDENTIAL } from '../atoms/input.ts';
import { Chip } from '../atoms/chip.ts';
import { wireSuggestions } from './address-suggestions.ts';
import type { FindAddresses } from './address-suggestions.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface RecipientFieldOptions {
  /** 'To', 'Cc'. */
  label: string;
  values?: string[];
  /** Accessible name of the button that removes an address. */
  removeLabel: (address: string) => string;
  /** Finds the known addresses that hold what is typed, which the line offers under it; without it, nothing is offered. */
  suggest?: FindAddresses;
}

export interface RecipientFieldHandle {
  element: HTMLDivElement;
  getValues(): string[];
  setValues(values: string[]): void;
  onChange(listener: () => void): void;
  /** Puts the member where an address is typed. */
  focus(): void;
}

const isAddress = (text: string): boolean => /^[^@\s]+@[^@\s]+$/.test(text);
const typedIn = (input: HTMLInputElement): string[] => input.value.split(/[,;\s]+/).map((a) => a.trim()).filter(Boolean);

/** Wires the place to type: Enter, a comma or leaving it adds what was typed; Backspace when it is empty removes the last address. */
function wireTyping(input: HTMLInputElement, current: () => string[], change: (next: string[]) => void): void {
  const commit = (): void => {
    const typed = typedIn(input);
    if (!typed.length) return;
    input.value = '';
    change([...current(), ...typed]);
  };
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      commit();
      input.focus();
    } else if (event.key === 'Backspace' && !input.value && current().length) {
      change(current().slice(0, -1));
      input.focus();
    }
  });
  input.addEventListener('blur', commit);
}

/** Adds an address taken among those offered, in place of the word being typed: what was typed before it is kept as typed. */
const taking = (input: HTMLInputElement, current: () => string[], change: (next: string[]) => void) => (address: string): void => {
  const before = typedIn(input).slice(0, -1);
  input.value = '';
  change([...current(), ...before, address]);
  input.focus();
};

/**
 * Addresses shown one by one, each removable, with a place to type another: Enter, a comma
 * or leaving the field adds it; Backspace in the empty field removes the last one. Given how
 * to find them, the known addresses that hold what is typed are offered under the line.
 */
export function RecipientField({ label, values = [], removeLabel, suggest }: RecipientFieldOptions): RecipientFieldHandle {
  let addresses: string[] = [];
  const listeners: (() => void)[] = [];
  const input = h('input', { ...NOT_A_CREDENTIAL, class: 'recipients__input', type: 'email', 'aria-label': label });
  const element = h('div', { class: 'recipients' });
  const chip = (address: string): HTMLSpanElement =>
    Chip(address, { invalid: !isAddress(address), removeLabel: removeLabel(address), onRemove: () => change(addresses.filter((a) => a !== address)) });
  const show = (next: string[]): void => {
    addresses = [...new Set(next)];
    element.replaceChildren(h('span', { class: 'recipients__label' }, label), ...addresses.map(chip), input);
  };
  const change = (next: string[]): void => (show(next), listeners.forEach((listener) => listener()));
  // What is offered answers its keys first: Enter takes the address ready rather than what is typed.
  if (suggest) wireSuggestions(element, input, suggest, () => addresses, taking(input, () => addresses, change));
  wireTyping(input, () => addresses, change);
  show(values);
  return { element, getValues: () => [...addresses], setValues: show, onChange: (listener) => void listeners.push(listener), focus: () => input.focus() };
}

/** A line of the head of a message that holds one thing under its label, as the recipients hold addresses: the mailbox it leaves from, its subject. */
export const HeadLine = (label: string, control: Child): HTMLDivElement => h('div', { class: 'recipients' }, h('span', { class: 'recipients__label' }, label), control);

/** The place a subject is typed in, on its line. */
export const SubjectInput = (label: string, value = ''): HTMLInputElement => h('input', { ...NOT_A_CREDENTIAL, class: 'recipients__input', type: 'text', maxlength: 250, 'aria-label': label, value });
