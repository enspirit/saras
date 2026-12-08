// RemoveAdministratorRole — an administrator takes the administrator role away from a member.
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { changeRole } from './change-role.ts';

export const removeAdministratorRole = operation({
  name: 'RemoveAdministratorRole',
  call: (world, actor: Actor, memberId: unknown): Promise<void> => changeRole(world, actor, memberId, 'user'),
});
