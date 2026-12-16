// ConnectMailboxByServers — a member connects a mailbox by naming its mail servers and giving
// its password.
import { errorMessage } from '../../tooling/errors.ts';
import { connectsAsShared, notLetIn, serversGiven } from './computations/mailboxes.ts';
import type { ServersGiven } from './computations/mailboxes.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import type { AccountRow } from '../model/mailbox.ts';
import type { Actor } from '../world.ts';
import { connectMailbox } from './connect-mailbox.ts';

export const connectMailboxByServers = operation({
  name: 'ConnectMailboxByServers',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, given: ServersGiven): Promise<AccountRow> => {
    const { email, displayName, credentials } = accepted(serversGiven(given));
    const shared = connectsAsShared(actor, given.shared);
    try {
      await world.mail.imapProvider({ email, display_name: displayName }, credentials).verify();
    } catch (e) {
      throw notLetIn(errorMessage(e));
    }
    return connectMailbox(world, actor, { kind: 'imap', address: email, displayName, shared, mayChange: true }, credentials);
  },
});
