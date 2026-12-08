// DeleteMember — an administrator removes a member from the organisation: their membership
// of it ends.
//
// At the same moment as another administrator takes the role from who asks, the one removed may
// be the last: the administrators are counted, the organisation held, and the last is not removed.
import { isAdministrator, mayDeleteMember, mayRemoveAdministratorRole } from './computations/access.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { administratorsOf, endMembership, handOverWhatTheyMade, memberOf } from './state/members.ts';
import type { Actor } from '../world.ts';

export const deleteMember = operation({
  name: 'DeleteMember',
  call: async ({ db }, actor: Actor, memberId: unknown): Promise<void> => {
    accepted(isAdministrator(actor));
    const target = await memberOf(db, actor.organization.id, memberId);
    accepted(mayDeleteMember(target.id, actor.member.id));
    accepted(mayRemoveAdministratorRole(target.role, await administratorsOf(db, actor.organization.id)));
    await handOverWhatTheyMade(db, actor.organization.id, target.id, actor.member.id);
    await endMembership(db, target.id, actor.organization.id);
  },
});
