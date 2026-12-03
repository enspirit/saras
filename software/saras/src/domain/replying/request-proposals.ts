// RequestProposals — a member asks for the proposals of a mailbox now, whatever the organisation chose
// for fetching. The software writes them (prepare-proposals.ts), as the mailbox's owner.
//
//   ReqPre   the member may use the mailbox
import type { ServerProblem } from '../../tooling/messages.ts';
import { mailboxFor } from '../state/mailboxes.ts';
import type { Actor, World } from '../world.ts';
import { prepareProposalsOf } from './prepare-proposals.ts';

/** What went wrong, if anything: the member who asked is told, and the mailbox keeps none of it. */
export const requestProposals = async (world: World, actor: Actor, mailboxId: unknown): Promise<ServerProblem | null> =>
  prepareProposalsOf(world, await mailboxFor(world.db, actor, mailboxId));
