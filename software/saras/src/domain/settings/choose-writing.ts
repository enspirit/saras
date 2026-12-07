// ChooseWriting — an administrator chooses when proposals are written for the emails to
// handle: the second of the two steps an email goes through.
//
//   DomPre   (none)
//   DomPost  proposals are written on demand, at fetch, or at fetch and filed in the mailbox's drafts
//   ReqPre   the member is an administrator
//            it is one of those three: nothing sends by itself
import { isAdministrator } from '../access/computations/access.ts';
import { writingGiven } from './computations/settings.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { keepOfOrganization } from '../access/state/settings.ts';
import type { Actor } from '../world.ts';

export const chooseWriting = operation({
  name: 'ChooseWriting',
  call: async ({ db }, actor: Actor, value: unknown): Promise<void> => {
    accepted(isAdministrator(actor));
    const writing = accepted(writingGiven(value));
    await keepOfOrganization(db, actor.organization.id, 'writing', writing);
  },
});
