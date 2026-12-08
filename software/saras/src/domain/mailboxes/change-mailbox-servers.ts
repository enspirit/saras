// ChangeMailboxServers — the one who manages a mailbox reached by its servers corrects them:
// a host that moved, a port, the user name, and the password if it changed too.
import { errorMessage } from '../../tooling/errors.ts';
import { isRenewedByPassword, notLetIn, withServers } from './computations/mailboxes.ts';
import type { ServersGiven } from './computations/mailboxes.ts';
import type { ImapCredentials } from '../model/mailbox.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { mailboxToRenew, renewWith } from './renew-mailbox-credentials.ts';

export const changeMailboxServers = operation({
  name: 'ChangeMailboxServers',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, mailboxId: unknown, given: ServersGiven): Promise<void> => {
    const mailbox = await world.db.transaction((tx) => mailboxToRenew(tx, actor, mailboxId));
    accepted(isRenewedByPassword(mailbox));
    const credentials = accepted(withServers(world.vault.open<ImapCredentials>(mailbox.config_enc), mailbox.email, given));
    try {
      await world.mail.imapProvider(mailbox, credentials).verify();
    } catch (e) {
      throw notLetIn(errorMessage(e));
    }
    await renewWith(world, mailbox, credentials);
  },
});
