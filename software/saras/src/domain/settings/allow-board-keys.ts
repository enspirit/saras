// AllowBoardKeys — an administrator says whether the members of the organisation may give an AI agent a key to one of their
// boards (decision 0160). Where they may not, no key is made, and those there are open nothing, until it is allowed again.
import { isAdministrator } from '../access/computations/access.ts';
import { keepOfOrganization } from '../access/state/settings.ts';
import { operation } from '../operation.ts';
import { accept, accepted, refuse } from '../refusal.ts';
import type { Actor } from '../world.ts';

export const allowBoardKeys = operation({
  name: 'AllowBoardKeys',
  call: async ({ db }, actor: Actor, value: unknown): Promise<void> => {
    accepted(isAdministrator(actor));
    const allowed = accepted(typeof value === 'boolean' ? accept(value) : refuse('invalid', 'organization.invalidBoardKeys'));
    await keepOfOrganization(db, actor.organization.id, 'boardKeys', allowed);
  },
});
