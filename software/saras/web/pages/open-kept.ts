// The thread open in a list of what is unread: reading it makes it read, and its line would go from under the reader. It stays in
// the list, said read, while it is open, and goes once another is, or none (decision 0155).

import type { BoardFilter } from '../../shared/board.ts';
import type { ThreadSummary } from '../../shared/email.ts';

/** A list with a thread it no longer holds, read since, back in its place by its date; as it is when it holds it. */
export function withOpen(threads: ThreadSummary[], open: ThreadSummary): ThreadSummary[] {
  if (threads.some(({ id }) => id === open.id)) return threads;
  const after = threads.findIndex(({ date }) => date < open.date);
  const at = after < 0 ? threads.length : after;
  return [...threads.slice(0, at), { ...open, unread: 0 }, ...threads.slice(at)];
}

/** The thread open, as the list last held it. */
let held: ThreadSummary | undefined;

/** The threads of a list as they are shown: where its filter keeps only what is unread, the thread open with them, when the list held it as it was opened. */
export function keepsOpen({ unread }: BoardFilter, threads: ThreadSummary[], openId: number | null): ThreadSummary[] {
  held = threads.find(({ id }) => id === openId) ?? (held?.id === openId ? held : undefined);
  return unread && held ? withOpen(threads, held) : threads;
}
