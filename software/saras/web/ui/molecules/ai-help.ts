import { Button } from '../atoms/button.ts';
import { h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { popover } from '../popover.ts';

/** What the help sends, behind the lock at the end of its line: its words are its name and tooltip, and a press shows them under it. */
function NoteIcon(note: string): HTMLSpanElement {
  const anchor = h('span', { class: 'ai-help__info' });
  const button = Button(note, { variant: 'ghost', size: 'small', icon: 'lock', iconOnly: true, opens: 'dialog' });
  button.addEventListener('click', popover(anchor, button, () => h('div', { class: 'ai-help__note', role: 'dialog', 'aria-label': note }, note), 'end'));
  anchor.append(button);
  return anchor;
}

/** The optional kinds of AI help, as equals, on one line; what they send behind the lock at its end. */
export function AiHelp({ label, note }: { label: string; note?: string }, ...actions: Child[]): HTMLDivElement {
  return h('div', { class: 'ai-help' },
    h('div', { class: 'ai-help__row' }, h('span', { class: 'ai-help__label' }, label), actions, note && NoteIcon(note)),
  );
}

/** In place of the help while the AI isn't set up: what it will do once it is, and who can set it up. */
export function AiHelpOff({ title, text }: { title: string; text: Child }): HTMLDivElement {
  return h('div', { class: 'ai-help ai-help--off' },
    h('p', { class: 'ai-help__label' }, title),
    h('p', { class: 'ai-help__text' }, text),
  );
}
