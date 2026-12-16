// ChoosePuttingBack — an administrator chooses whether the emails saras archived in a mailbox
// are put back in its inbox when their conversation meets no case of "Archived when" any more
// (decision 0100). Every conversation is looked at again: what was archived and is wanted no
// more goes back, or stays, as chosen.
import { isAdministrator } from '../access/computations/access.ts';
import { operation } from '../operation.ts';
import { accept, accepted, refuse } from '../refusal.ts';
import { keepOfOrganization } from '../access/state/settings.ts';
import { tellAll } from '../emails/state/told.ts';
import type { Actor } from '../world.ts';

export const choosePuttingBack = operation({
  name: 'ChoosePuttingBack',
  call: async ({ db }, actor: Actor, value: unknown): Promise<void> => {
    accepted(isAdministrator(actor));
    const putsBack = accepted(typeof value === 'boolean' ? accept(value) : refuse('invalid', 'organization.invalidPuttingBack'));
    await keepOfOrganization(db, actor.organization.id, 'archivesOneWay', !putsBack);
    await tellAll(db, actor.organization.id);
  },
});
