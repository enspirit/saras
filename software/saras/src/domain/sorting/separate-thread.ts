// SeparateThread — a member has every conversation merged into the thread of an email stand on its own card again.
import { inThreads, mergingIn, separate } from '../emails/state/merged.ts';
import { emailFor } from '../emails/state/emails.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';

export const separateThread = operation({
  name: 'SeparateThread',
  call: async ({ db }, actor: Actor, emailId: unknown): Promise<void> => {
    const email = await emailFor(db, actor, emailId);
    await mergingIn(db, email.account_id);
    // Read again once alone: another may have merged it, or separated it, meanwhile.
    const [now] = await inThreads(db, actor, [email.id]);
    if (now) await separate(db, now.thread);
  },
});
