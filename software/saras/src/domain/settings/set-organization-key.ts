// SetOrganizationKey, RemoveOrganizationKey — an administrator gives the organisation its own
// key for the AI, or takes it back.
import { isAdministrator } from '../access/computations/access.ts';
import { clipped } from '../given.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { keepOfOrganization } from '../access/state/settings.ts';
import type { Actor } from '../world.ts';

export const setOrganizationKey = operation({
  name: 'SetOrganizationKey',
  call: async ({ db, vault }, actor: Actor, value: unknown): Promise<void> => {
    accepted(isAdministrator(actor));
    const key = clipped(value, 500);
    await keepOfOrganization(db, actor.organization.id, 'sealedKey', key ? vault.seal(key) : null);
  },
});
