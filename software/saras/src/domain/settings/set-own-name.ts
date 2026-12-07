// SetOwnName — a member says how the other members should see them.
//
//   DomPre   (none)
//   DomPost  the member's name is this one
import { clipped } from '../computations/given.ts';
import { operation } from '../operation.ts';
import { keepOfMember } from '../access/state/settings.ts';
import type { Actor } from '../world.ts';

export const setOwnName = operation({
  name: 'SetOwnName',
  call: async ({ db }, { member }: Actor, value: unknown): Promise<void> => keepOfMember(db, member.id, 'name', clipped(value, 120)),
});
