// RenameOrganization — an administrator changes the name of the organisation.
//
//   DomPre   (none)
//   DomPost  the organisation has this name
//   ReqPre   the member is an administrator
//   ReqPost  an empty name changes nothing
import { isAdministrator } from '../computations/access.ts';
import { clipped } from '../computations/given.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { keepOfOrganization } from '../access/state/settings.ts';
import type { Actor } from '../world.ts';

export const renameOrganization = operation({
  name: 'RenameOrganization',
  call: async ({ db }, actor: Actor, value: unknown): Promise<void> => {
    accepted(isAdministrator(actor));
    const name = clipped(value, 120);
    if (name) await keepOfOrganization(db, actor.organization.id, 'name', name);
  },
});
