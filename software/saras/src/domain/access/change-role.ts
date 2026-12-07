// What AppointAdministrator and RemoveAdministratorRole have in common: an administrator
// changes the role of a member of the organisation: the role they have in it, and in no other.
import type { Role } from '../model/member.ts';
import { isAdministrator, mayRemoveAdministratorRole } from '../computations/access.ts';
import { accepted } from '../refusal.ts';
import { administratorsOf, memberOf, setRole } from '../state/members.ts';
import type { Actor, Transacted } from '../world.ts';

export async function changeRole({ db }: Transacted, actor: Actor, memberId: unknown, role: Role): Promise<void> {
  accepted(isAdministrator(actor));
  const target = await memberOf(db, actor.organization.id, memberId);
  if (role === 'user') accepted(mayRemoveAdministratorRole(target.role, await administratorsOf(db, actor.organization.id)));
  await setRole(db, target.id, actor.organization.id, role);
}
