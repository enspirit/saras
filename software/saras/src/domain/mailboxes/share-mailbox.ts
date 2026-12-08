// ShareMailbox — an administrator shares with the organisation a mailbox they connected as their own.
import { mayManage, mayShareMailbox } from './computations/mailboxes.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { mailboxFor, shareMailbox as keepShared } from './state/mailboxes.ts';
import type { Actor } from '../world.ts';

export const shareMailbox = operation({
  name: 'ShareMailbox',
  call: async ({ db }, actor: Actor, mailboxId: unknown): Promise<void> => {
    const mailbox = await mailboxFor(db, actor, mailboxId);
    accepted(mayManage(actor, mailbox));
    accepted(mayShareMailbox(actor));
    await keepShared(db, mailbox.id);
  },
});
