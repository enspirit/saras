// SetAsideAutomatedFirst — an administrator says whether plainly automated mail is set aside
// by rule, before anything else looks at it.
//
//   DomPre   (none)
//   DomPost  it is, or it is not
//   ReqPre   the member is an administrator
import { isAdministrator } from '../access/computations/access.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { keepOfOrganization } from '../access/state/settings.ts';
import type { Actor } from '../world.ts';

export const setAsideAutomatedFirst = operation({
  name: 'SetAsideAutomatedFirst',
  call: async ({ db }, actor: Actor, value: boolean): Promise<void> => {
    accepted(isAdministrator(actor));
    await keepOfOrganization(db, actor.organization.id, 'skipAutomated', value);
  },
});
