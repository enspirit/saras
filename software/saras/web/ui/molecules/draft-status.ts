import { Icon } from '../atoms/icon.ts';
import type { IconName } from '../atoms/icon.ts';
import { Spinner } from '../atoms/spinner.ts';
import { append, cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';

/** How the draft of a reply stands: being kept, kept, not kept, or dropped. */
export type DraftState = 'saving' | 'saved' | 'failed' | 'discarded';

const ICONS: Record<Exclude<DraftState, 'saving'>, IconName> = { saved: 'check', failed: 'triangle-alert', discarded: 'trash' };

/** What is worth interrupting a screen reader for: not each time the draft is kept, which is every few words. */
const ANNOUNCED: DraftState[] = ['failed', 'discarded'];

export interface DraftStatusHandle {
  element: HTMLSpanElement;
  /** Says how the draft stands, and offers what can be done about it. */
  say(state: DraftState, text: string, action?: Child): void;
  /** Says nothing: no draft is kept. */
  clear(): void;
}

/** How the draft of a reply stands, said beside its actions: a draft is kept by itself, and this is where one sees that it was. */
export function DraftStatus(): DraftStatusHandle {
  const element = h('span', { class: 'draft-status', hidden: true });
  return {
    element,
    say(state, text, action) {
      element.className = cx('draft-status', `draft-status--${state}`);
      if (ANNOUNCED.includes(state)) element.setAttribute('role', 'status');
      else element.removeAttribute('role');
      element.replaceChildren();
      append(element, state === 'saving' ? Spinner() : Icon(ICONS[state], { size: 'small' }), text, action);
      element.hidden = false;
    },
    clear: () => void (element.hidden = true),
  };
}
