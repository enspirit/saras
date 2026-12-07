// SetSignature — a member gives the signature their proposals end with.
//
//   DomPre   (none)
//   DomPost  the member's signature is this one
import { clipped } from '../computations/given.ts';
import { operation } from '../operation.ts';
import { keepOfMember } from '../access/state/settings.ts';
import type { Actor } from '../world.ts';

export const setSignature = operation({
  name: 'SetSignature',
  call: async ({ db }, { member }: Actor, value: unknown): Promise<void> => keepOfMember(db, member.id, 'signature', clipped(value, 2000)),
});
