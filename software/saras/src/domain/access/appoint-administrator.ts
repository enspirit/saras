// AppointAdministrator — an administrator gives a member the administrator role.
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { changeRole } from './change-role.ts';

export const appointAdministrator = operation({
  name: 'AppointAdministrator',
  call: (world, actor: Actor, memberId: unknown): Promise<void> => changeRole(world, actor, memberId, 'admin'),
});
