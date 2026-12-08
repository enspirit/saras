// NameMailbox — the one who manages a mailbox changes the name its replies show to recipients.
import { mailboxNameGiven, mayManage } from './computations/mailboxes.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { mailboxFor, nameMailbox as keepName } from './state/mailboxes.ts';
import type { Actor } from '../world.ts';

export const nameMailbox = operation({
  name: 'NameMailbox',
  call: async ({ db }, actor: Actor, mailboxId: unknown, name: unknown): Promise<void> => {
    const mailbox = await mailboxFor(db, actor, mailboxId);
    accepted(mayManage(actor, mailbox));
    await keepName(db, mailbox.id, mailboxNameGiven(name));
  },
});
