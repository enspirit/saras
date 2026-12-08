// DisconnectMailbox — the one who manages a mailbox takes it away from saras.
import { mayManage } from './computations/mailboxes.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { forgetMailbox, mailboxFor } from './state/mailboxes.ts';
import type { Actor } from '../world.ts';

export const disconnectMailbox = operation({
  name: 'DisconnectMailbox',
  call: async ({ db }, actor: Actor, mailboxId: unknown): Promise<void> => {
    const mailbox = await mailboxFor(db, actor, mailboxId);
    accepted(mayManage(actor, mailbox));
    await forgetMailbox(db, mailbox.id);
  },
});
