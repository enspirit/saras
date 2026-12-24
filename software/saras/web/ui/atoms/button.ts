import { Icon } from './icon.ts';
import type { IconName, Size } from './icon.ts';
import { Label } from './label.ts';
import { Spinner } from './spinner.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

/**
 * 'danger' marks a destructive action among others; 'destructive' is the same action about to
 * happen, in a confirmation. 'ghost' has no frame. 'tool' is a compact button of a toolbar.
 */
export type ButtonVariant = 'default' | 'primary' | 'danger' | 'destructive' | 'ghost' | 'link' | 'tool' | 'ai' | 'ai-strong';

export interface ButtonOptions {
  variant?: ButtonVariant;
  size?: Size;
  /** Shown before the label. */
  icon?: IconName;
  /** Shows the icon alone; the label becomes the accessible name and the tooltip. */
  iconOnly?: boolean;
  type?: 'button' | 'submit';
  /** Takes the full width of its container. */
  block?: boolean;
  /** Without frame nor rounding: for a button that is one part of a joined control. */
  flush?: boolean;
  title?: string;
  /** What follows the label: the value the button has (its label is then the name of it, quieter), the chevron of what it opens. */
  trailing?: Child;
  /** What it opens under itself, when it opens something: it then says whether that is open. */
  opens?: 'menu' | 'dialog';
  onClick?: (event: MouseEvent) => void;
}

export function Button(label: string, { variant = 'default', size = 'medium', icon, iconOnly = false, type = 'button', block = false, flush = false, title, trailing, opens, onClick }: ButtonOptions = {}): HTMLButtonElement {
  const className = cx('btn', variant !== 'default' && `btn--${variant}`, size !== 'medium' && `btn--${size}`, iconOnly && 'btn--icon-only', block && 'btn--block', flush && 'btn--flush');
  const named = !iconOnly && Label(label, trailing ? 'btn__name' : undefined);
  return h('button', { class: className, type, title: title ?? (iconOnly ? label : undefined), 'aria-label': iconOnly ? label : null, 'aria-haspopup': opens, 'aria-expanded': opens && 'false', onclick: onClick },
    icon && Icon(icon, { size: size === 'small' ? 'small' : 'medium' }), named, trailing);
}

/** The cross that takes something away or clears it: the one there is. Small unless said; tiny, it is what a chip holds, in the chip's colour; flush, a part of a joined control. */
export function ClearButton(label: string, onClick: () => void, { tiny = false, flush = false, size = 'small' }: { tiny?: boolean; flush?: boolean; size?: Size } = {}): HTMLButtonElement {
  const button = Button(label, { variant: 'ghost', size, icon: 'x', iconOnly: true, flush, onClick });
  if (tiny) button.className += ' btn--tiny';
  return button;
}

/** Puts a button in its busy state (a spinner in place of its icon, no click) or takes it out of it. */
export function setBusy(button: HTMLButtonElement, busy: boolean): void {
  button.querySelector(':scope > .spinner')?.remove();
  if (busy) button.prepend(Spinner());
  button.disabled = busy;
  if (busy) button.setAttribute('aria-busy', 'true');
  else button.removeAttribute('aria-busy');
}

export interface ButtonLinkOptions {
  href?: string;
  variant?: ButtonVariant;
  size?: Size;
  /** Keeps it visible but inert; `title` should say why. */
  disabled?: boolean;
  title?: string;
  /** Shown before the label. */
  icon?: IconName;
  /** Its glyph alone, where there is no room for words: the label is then what it is called, and its tooltip. */
  iconOnly?: boolean;
}

/** A link that looks like a button. */
export function ButtonLink(label: string, { href, variant = 'default', size = 'medium', disabled = false, title, icon, iconOnly = false }: ButtonLinkOptions = {}): HTMLElement {
  const className = cx('btn', variant !== 'default' && `btn--${variant}`, size !== 'medium' && `btn--${size}`, iconOnly && 'btn--icon-only');
  const content = [icon && Icon(icon, { size: size === 'small' ? 'small' : 'medium' }), !iconOnly && Label(label)];
  const named = iconOnly ? { title: title ?? label, 'aria-label': label } : { title };
  return disabled ? h('span', { class: className, 'aria-disabled': 'true', ...named }, content) : h('a', { class: className, href, ...named }, content);
}
