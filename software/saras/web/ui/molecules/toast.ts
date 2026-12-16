import { h } from '../dom.ts';

/** What a toast offers beside what it says: one word that takes back what was just done. */
export interface ToastAction {
  label: string;
  onClick: () => void;
}

export type Toast = (message: string, isError?: boolean, action?: ToastAction) => void;

/** How long a toast that says an error, or offers something, stays when its page says nothing else: in seconds. */
const STAYS_SECONDS = 8;

/**
 * Drives the single toast element of the page. An error stays longer, and so does a toast that offers something: there is a word to
 * read, and to reach. A page that offers to take something back says for how long (`staysSeconds`), which others may wait on.
 */
export function createToast(el: HTMLElement, staysSeconds: number = STAYS_SECONDS): Toast {
  let timer: ReturnType<typeof setTimeout> | undefined;
  el.classList.add('toast');
  const hide = (): void => void (el.hidden = true);
  return (message, isError = false, action) => {
    el.replaceChildren(message, ...(action ? [h('button', { class: 'toast__action', type: 'button', onclick: () => (hide(), action.onClick()) }, action.label)] : []));
    el.classList.toggle('toast--error', isError);
    el.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(hide, isError || action ? staysSeconds * 1000 : 3500);
  };
}
