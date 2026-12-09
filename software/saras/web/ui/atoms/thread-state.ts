import { cx, h } from '../dom.ts';

/** Where a conversation stands between them and us: who wrote last, or what is being written to them, by a member or by the AI. */
export type ThreadStateIs = 'theirs' | 'ours' | 'draft' | 'ai';

/** The state of a conversation, in words, in a pill: an outline when they wrote last and we are to answer, a quiet ground when we did, dashed while a draft is kept, in the AI's colour when that draft is the AI's. */
export const ThreadState = (label: string, is: ThreadStateIs): HTMLSpanElement => h('span', { class: cx('thread-state', `thread-state--${is}`) }, label);
