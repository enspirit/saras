// SetSignature — a member gives the signature their proposals end with.
//
//   DomPre   (none)
//   DomPost  the member's signature is this one
import { clipped } from '../computations/given.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';

export const setSignature = operation({
  name: 'SetSignature',
  call: async ({ db }, { member }: Actor, value: unknown): Promise<void> => void (await db.run('UPDATE users SET signature = $1 WHERE id = $2', [clipped(value, 2000), member.id])),
});
