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

/** A search field folded behind its button, small, where room is scarce: the button beside a title, the field on a line of its own, open while it holds a search; left empty, it folds again. */
export function FoldedSearchField(options: SearchFieldOptions): FoldedSearch {
  const field = SearchField(options);
  const input = field.querySelector('input')!;
  const open = (): void => void ((field.hidden = false), button.setAttribute('aria-expanded', 'true'), input.focus());
  const button = Button(options.label, { variant: 'ghost', size: 'small', icon: 'search', iconOnly: true, onClick: open });
  field.hidden = !options.value;
  button.setAttribute('aria-expanded', String(!field.hidden));
  input.addEventListener('blur', () => void (input.value || ((field.hidden = true), button.setAttribute('aria-expanded', 'false'))));
  return { button, field, open };
}

/** Under a search field, while something is searched: where it was searched, and a way to search further. */
export const SearchScope = (text: Child, further?: Child): HTMLParagraphElement => h('p', { class: 'search-scope' }, text, further && [' ', further]);
