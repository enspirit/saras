// UndoSendNewEmail — who sent a new email takes it back before it left: it is their draft again,
// as it was written, and nothing was sent. Once the mailbox is asked it has left (decisions 0060, 0072).
import { backToDraft } from '../emails/state/leaving-replies.ts';
import { newEmailOf } from '../emails/state/new-emails.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { leavingOfNew } from './hand-over.ts';
import { mayDecideOf, OF_A_NEW_EMAIL } from '../replying/computations/leaving.ts';

export const undoSendNewEmail = operation({
  name: 'UndoSendNewEmail',
  call: async ({ db }, actor: Actor, id: unknown): Promise<void> => {
    const mine = await newEmailOf(db, actor, id);
    accepted(mayDecideOf(leavingOfNew(mine), actor.member.id, OF_A_NEW_EMAIL));
    await backToDraft(db, mine!.id, null);
  },
});
