// RequestProposals — a member asks for the proposals of a mailbox now, whatever the organisation chose
// for fetching. The software writes them (prepare-proposals.ts), as the mailbox's owner.
import type { ServerProblem } from '../../tooling/messages.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { aiAllowed } from '../settings/computations/key-in-force.ts';
import { mailboxFor } from '../mailboxes/state/mailboxes.ts';
import type { Actor } from '../world.ts';
import { prepareFor } from './prepare-proposals.ts';

/** What went wrong, if anything: the member who asked is told, and the mailbox keeps none of it. */
export const requestProposals = operation({
  name: 'RequestProposals',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, mailboxId: unknown): Promise<ServerProblem | null> => {
    const mailbox = await world.db.transaction((tx) => mailboxFor(tx, actor, mailboxId));
    accepted(aiAllowed(actor.organization));
    return prepareFor(world, mailbox);
  },
});
