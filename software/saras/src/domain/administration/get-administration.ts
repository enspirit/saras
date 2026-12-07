// GetAdministration — observation: the figures of the whole installation, for its operators: its
// organisations, the administrators of each, and the headline figures, as of `now`.
import type { Administration } from '../../../shared/administration.ts';
import { administrationOf } from '../computations/dashboard.ts';
import { operation } from '../operation.ts';
import { accountsMadeAt, membershipsRead, organizationsRead } from '../state/administration.ts';

export const getAdministration = operation({
  name: 'GetAdministration',
  call: async ({ db }, now: Date): Promise<Administration> =>
    administrationOf(now, { organizations: await organizationsRead(db), memberships: await membershipsRead(db), accounts: await accountsMadeAt(db) }),
});
