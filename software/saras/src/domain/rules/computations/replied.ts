// Pure: what the rules give the threads that emails of theirs join at a fetch (decision 0096). The event is `replied`: of each
// thread, the newest of the emails of theirs a batch brings is asked, wherever the thread stands; the rule says which steps, and
// it may move a thread a member put there, which is what the member who wrote the line asked. A line on any email answers it too,
// in every step (decision 0103).
import { isNewsletter } from '../../../../shared/rule.ts';
import type { Joining } from '../../emails/computations/threads.ts';
import { heldOnceGiven } from './given.ts';
import type { Held } from './given.ts';
import { SORTING, saidBy } from './rules.ts';
import type { LinesByDomain } from './sorting-lines.ts';

/** A thread a reply joins, as it stands: what it holds, read before the rule is asked. */
export type Replied = Held & { id: number };

/** Of the replies of a batch, oldest first, the newest of each thread. */
export const newestByThread = (replies: Joining[]): Joining[] => [...new Map(replies.map((reply) => [reply.thread, reply])).values()];

/** What each thread holds once the rules gave it what they say of the reply that joins it: those they change, with what they held. */
export function givenOnReply(mailbox: number, replies: Joining[], threads: Replied[], lines: LinesByDomain): { id: number; was: Held; next: Held }[] {
  const held = new Map(threads.map((thread) => [thread.id, thread]));
  return newestByThread(replies).flatMap(({ thread, fromAddr, subject, headers }) => {
    const was = held.get(thread);
    if (!was) return [];
    const asked = { mailbox, status: was.status, fromAddr, subject, newsletter: isNewsletter(headers ?? {}), us: false, answers: true, written: false };
    const gives = saidBy(SORTING, 'replied', asked, lines);
    const next = gives && heldOnceGiven(was, gives, SORTING.kind);
    return next ? [{ id: thread, was, next }] : [];
  });
}
