// UndoSendReply — who sent a reply takes it back before it left: it is a draft again, as it was
// written. Nothing was sent and nothing reaches the mailbox. A reply the mailbox is being asked to
// send has left: it is marked as handed in the transaction that decides so, which this one waits
// for (decision 0060).
import { mayDecideOf } from './computations/leaving.ts';
import { accepted } from '../refusal.ts';
import { emailFor } from '../emails/state/emails.ts';
import { backToDraft, leavingOf } from '../emails/state/leaving-replies.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';

export const undoSendReply = operation({
  name: 'UndoSendReply',
  call: async ({ db }, actor: Actor, emailId: unknown): Promise<void> => {
    const row = await emailFor(db, actor, emailId);
    const leaving = await leavingOf(db, row.id);
    accepted(mayDecideOf(leaving && { sentBy: leaving.user_id, handed: Boolean(leaving.handed_at) }, actor.member.id));
    await backToDraft(db, leaving!.id, null);
  },
});
