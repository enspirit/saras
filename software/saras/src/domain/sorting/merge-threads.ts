// MergeThreads — a member has the thread of an email take those of others: one card, which holds all their emails.
import type { ThreadsMerged } from '../../../shared/merged.ts';
import { inThreads, merge, mergingIn } from '../emails/state/merged.ts';
import { isLeavingIn } from '../emails/state/leaving-replies.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import { namedToMerge } from './computations/merging.ts';
import type { Actor } from '../world.ts';

export const mergeThreads = operation({
  name: 'MergeThreads',
  call: async ({ db }, actor: Actor, id: unknown, ids: unknown): Promise<ThreadsMerged> => {
    const named = namedToMerge(id, ids);
    if (!named.length) throw new Refusal('invalid', 'emails.mergeInvalid');
    const seen = await inThreads(db, actor, named);
    if (seen.length < named.length) throw new Refusal('notFound', 'emails.notFound');
    if (seen.some(({ mailbox }) => mailbox !== seen[0]!.mailbox)) throw new Refusal('invalid', 'emails.mergeOneMailbox');
    await mergingIn(db, seen[0]!.mailbox);
    const now = await inThreads(db, actor, named);
    const into = now.find((email) => email.id === named[0])!.thread;
    const others = [...new Set(now.map(({ thread }) => thread))].filter((thread) => thread !== into);
    if (!others.length) throw new Refusal('invalid', 'emails.mergeInvalid');
    // The step of the card may be one nobody replies in: the reply would come back as a draft, and nobody told.
    if (await isLeavingIn(db, [into, ...others])) throw new Refusal('conflict', 'emails.mergeLeaving');
    return { conversations: await merge(db, into, others) };
  },
});
