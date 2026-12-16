import { UNDO_SECONDS } from '../../../shared/rule.ts';
import { h } from '../dom.ts';

/** What a toast offers beside what it says: one word that takes back what was just done. */
export interface ToastAction {
  label: string;
  onClick: () => void;
}

export type Toast = (message: string, isError?: boolean, action?: ToastAction) => void;

/** Drives the single toast element of the page. An error stays longer, and so does a toast that offers something: there is a word to read, and to reach. */
export function createToast(el: HTMLElement): Toast {
  let timer: ReturnType<typeof setTimeout> | undefined;
  el.classList.add('toast');
  const hide = (): void => void (el.hidden = true);
  return (message, isError = false, action) => {
    el.replaceChildren(message, ...(action ? [h('button', { class: 'toast__action', type: 'button', onclick: () => (hide(), action.onClick()) }, action.label)] : []));
    el.classList.toggle('toast--error', isError);
    el.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(hide, isError || action ? UNDO_SECONDS * 1000 : 3500);
  };
}
