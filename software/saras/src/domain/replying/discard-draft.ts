// DiscardDraft — a member drops what waits to be sent for an email: the draft kept for it goes,
// and the proposals the AI wrote for it are set aside, put forward no more. The reply area then
// opens empty, and the thread says who wrote last. Nothing reaches the mailbox, a reply sent is
// not touched, and the thread stands where it stood. With nothing waiting, nothing changes
// (decision 0053).
import { emailFor } from '../emails/state/emails.ts';
import { dropWhatWaits } from '../emails/state/proposals.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';

export const discardDraft = operation({
  name: 'DiscardDraft',
  call: async ({ db }, actor: Actor, emailId: unknown): Promise<void> => {
    const row = await emailFor(db, actor, emailId);
    await dropWhatWaits(db, row.id);
  },
});
