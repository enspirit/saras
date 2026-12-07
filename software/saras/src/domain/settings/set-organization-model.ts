// SetOrganizationModel — an administrator chooses the model members write with unless they
// chose their own, or goes back to the server's.
//
//   DomPre   (none)
//   DomPost  the organisation's model is this one, or none: the server's then applies
//   ReqPre   the member is an administrator
//            it is named "provider/model"
import { isAdministrator } from '../access/computations/access.ts';
import { modelGiven } from './computations/settings.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { keepOfOrganization } from '../access/state/settings.ts';
import type { Actor } from '../world.ts';

export const setOrganizationModel = operation({
  name: 'SetOrganizationModel',
  call: async ({ db }, actor: Actor, value: unknown): Promise<void> => {
    accepted(isAdministrator(actor));
    const model = accepted(modelGiven(value));
    await keepOfOrganization(db, actor.organization.id, 'model', model);
  },
});
