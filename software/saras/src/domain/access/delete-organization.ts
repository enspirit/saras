// DeleteOrganization — an administrator deletes the organisation and all saras holds for it.
import { verifyPassword } from '../../tooling/crypto.ts';
import { isAdministrator, namesTheOrganization } from './computations/access.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import { forgetOrganization } from './state/members.ts';
import type { Actor } from '../world.ts';
import { withGuessingBrake } from './guessing-brake.ts';

export const deleteOrganization = operation({
  name: 'DeleteOrganization',
  call: (world, origin: string, actor: Actor, given: { password?: unknown; name?: unknown }): Promise<void> =>
    withGuessingBrake(world, origin, async () => {
      accepted(isAdministrator(actor));
      if (!verifyPassword(String(given.password || ''), actor.member.password_hash)) throw new Refusal('unauthenticated', 'auth.wrongPassword');
      accepted(namesTheOrganization(given.name, actor.organization.name));
      await forgetOrganization(world.db, actor.organization.id);
    }),
});
