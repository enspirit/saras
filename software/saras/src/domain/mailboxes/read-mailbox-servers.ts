// ReadMailboxServers — observation: the servers a mailbox is reached by, for who manages it. The
// password is never told.
//
//   ReqPre   the member may use the mailbox, and manages it
//            it is reached by its servers
import type { MailboxServers } from '../../../shared/mailbox.ts';
import { isRenewedByPassword, serversTold } from '../computations/mailboxes.ts';
import type { ImapCredentials } from '../model/mailbox.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { mailboxToRenew } from './renew-mailbox-credentials.ts';

export const readMailboxServers = operation({
  name: 'ReadMailboxServers',
  call: async ({ db, vault }, actor: Actor, mailboxId: unknown): Promise<MailboxServers> => {
    const mailbox = await mailboxToRenew(db, actor, mailboxId);
    accepted(isRenewedByPassword(mailbox));
    return serversTold(vault.open<ImapCredentials>(mailbox.config_enc));
  },
});
