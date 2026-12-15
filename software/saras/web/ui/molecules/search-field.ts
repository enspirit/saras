import { Button, ClearButton } from '../atoms/button.ts';
import { Icon } from '../atoms/icon.ts';
import { NOT_A_CREDENTIAL } from '../atoms/input.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';

export interface SearchFieldOptions {
  /** What is searched, said to who cannot see the field, and shown in it while it is empty. */
  label: string;
  clearLabel: string;
  value?: string;
  /** Called once typing pauses, and at once when the field is cleared. */
  onSearch: (text: string) => void;
}

/** How long typing pauses before what is typed is searched. */
const PAUSE_MS = 250;

/** A field to search a list with, as one types; Escape or its cross clears it. */
export function SearchField({ label, clearLabel, value = '', onSearch }: SearchFieldOptions): HTMLDivElement {
  let waiting: ReturnType<typeof setTimeout> | undefined;
  const input = h('input', { ...NOT_A_CREDENTIAL, class: 'search-field__input', type: 'search', value, placeholder: label, 'aria-label': label });
  const clear = ClearButton(clearLabel, () => ((input.value = ''), search('', true), input.focus()), { tiny: true });
  clear.hidden = !value;
  const search = (text: string, now = false): void => {
    clearTimeout(waiting);
    clear.hidden = !text;
    waiting = setTimeout(() => onSearch(text.trim()), now ? 0 : PAUSE_MS);
  };
  input.addEventListener('input', () => search(input.value));
  input.addEventListener('keydown', (event) => event.key === 'Escape' && input.value && (event.preventDefault(), (input.value = ''), search('', true)));
  return h('div', { class: 'search-field', role: 'search' }, Icon('search', { size: 'small' }), input, clear);
}

/** A search field behind a button, each put where it goes: who presses the button is given the field, the keyboard in it. */
export interface FoldedSearch {
  button: HTMLButtonElement;
  field: HTMLDivElement;
  /** Shows the field, and puts the keyboard in it. */
  open: () => void;
}

/** A search field folded behind its button, where room is scarce: the button on the line of a title, as tall as the buttons it joins there, the field on a line of its own, open while it holds a search; left empty, or the button pressed again, it folds again. */
export function FoldedSearchField(options: SearchFieldOptions): FoldedSearch {
  const field = SearchField(options);
  const input = field.querySelector('input')!;
  const shown = (yes: boolean): void => void ((field.hidden = !yes), button.setAttribute('aria-expanded', String(yes)));
  const open = (): void => void (shown(true), input.focus());
  // Pressed while the field is shown, the button folds it, what it held searched no more: the field may have lost the keyboard to it already.
  let wasShown = false;
  const fold = (): void => void (input.value && input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })), shown(false));
  const button = Button(options.label, { variant: 'ghost', icon: 'search', iconOnly: true, onClick: () => (wasShown ? fold() : open()) });
  button.addEventListener('pointerdown', () => (wasShown = !field.hidden));
  button.addEventListener('keydown', () => (wasShown = !field.hidden));
  shown(Boolean(options.value));
  input.addEventListener('blur', () => void (input.value || shown(false)));
  return { button, field, open };
}

/** Under a search field, while something is searched: where it was searched, and a way to search further. */
export const SearchScope = (text: Child, further?: Child): HTMLParagraphElement => h('p', { class: 'search-scope' }, text, further && [' ', further]);
