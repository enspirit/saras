// What the browser keeps of the settings of the organisation, so that a page does not ask the
// server again for what the last one read: its attributes, its prompts, its mailboxes, its sorting lines. Decision 0064.
//
// A reading is kept until an operation the member runs says it changes it (./operation.ts), and for
// a few minutes at most: what a colleague changed, or what the server did by itself, is seen after
// that, or on a reload.

import { forgetAhead } from './ahead.ts';

/** What is kept: each is a list the server gives of the organisation the browser acts in. */
export type Kept = 'attributes' | 'prompts' | 'mailboxes' | 'rules';

/** What an operation makes the browser forget: some of what is kept, or all of it. */
export type Forgotten = Kept[] | 'everything';

/** How long a reading is kept, in milliseconds: the last fetch of a mailbox, which the server makes by itself, is said no later. */
export const KEPT_FOR = 5 * 60_000;

interface Held {
  answer: Promise<unknown>;
  since: number;
}

const held = new Map<Kept, Held>();

/**
 * A reading of the server that is asked once, then answered from what was kept. Two pages asking
 * at once share one request; a reading that failed is not kept, nor one forgotten while it was asked.
 */
export function kept<T>(name: Kept, ask: () => Promise<T>, now: () => number = Date.now): () => Promise<T> {
  return () => {
    const have = held.get(name);
    if (have && now() - have.since < KEPT_FOR) return have.answer as Promise<T>;
    const mine: Held = { answer: ask(), since: now() };
    held.set(name, mine);
    mine.answer.catch(() => held.get(name) === mine && held.delete(name));
    return mine.answer as Promise<T>;
  };
}

/** Forgets what was kept: the next page that needs it asks the server. With everything goes what was read ahead (./ahead.ts). */
export function forget(forgotten: Forgotten): void {
  if (forgotten === 'everything') forgetAhead();
  if (forgotten === 'everything') held.clear();
  else for (const name of forgotten) held.delete(name);
}
