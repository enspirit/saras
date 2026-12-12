// UndoSendNewEmail — who sent a new email takes it back before it left: it is their draft again,
// as it was written. Nothing was sent, nothing reaches the mailbox, and no thread was begun. One
// the mailbox is being asked to send has left (decisions 0060, 0072).
import { mayDecideOf } from './computations/composing.ts';
import { backToDraft } from '../emails/state/leaving-replies.ts';
import { newEmailOf } from './state/new-emails.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import type { Actor } from '../world.ts';

export const undoSendNewEmail = operation({
  name: 'UndoSendNewEmail',
  call: async ({ db }, actor: Actor): Promise<void> => {
    const mine = await newEmailOf(db, actor);
    accepted(mayDecideOf(mine && { leaving: mine.mode === 'leaving', handed: Boolean(mine.handed_at) }));
    await backToDraft(db, mine!.id, null);
  },
});
