// DiscardDraft — a member drops what waits to be sent for an email: the draft kept for it goes,
// with the files attached to it (decision 0073), and the proposals the AI wrote for it are set aside, put forward no more. The reply area then
// opens empty, and the thread says who wrote last. Nothing reaches the mailbox, a reply sent is
// not touched, and the thread stands where it stood. With nothing waiting, nothing changes
// (decision 0053). While a reply to the email is leaving nothing waits: it is refused, until that
// reply left or was taken back (decision 0060).
import { emailFor } from '../emails/state/emails.ts';
import { dropFiles } from '../emails/state/files-to-send.ts';
import { isLeaving } from '../emails/state/leaving-replies.ts';
import { dropWhatWaits } from '../emails/state/proposals.ts';
import { Refusal } from '../refusal.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';

export const discardDraft = operation({
  name: 'DiscardDraft',
  call: async ({ db }, actor: Actor, emailId: unknown): Promise<void> => {
    const row = await emailFor(db, actor, emailId);
    if (await isLeaving(db, row.id)) throw new Refusal('conflict', 'reply.leaving');
    await dropWhatWaits(db, row.id);
    await dropFiles(db, { email: row.id });
  },
});
