// Pure: who may do what. Each route says the one permission it needs; whoever asks has those
// said here, and nothing else decides (decision 0161).
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import type { Actor } from '../../world.ts';

/**
 * What is to be had to be let through: to use saras as oneself, which every member may; to administer the organisation; to operate the
 * installation.
 */
export type Permission = 'use' | 'administer' | 'operate';

/** Of who asks, what their permissions are read from. */
export type Asking = { member: Pick<Actor['member'], 'operator'>; membership: Pick<Actor['membership'], 'role'> };

/** The permissions of who asks. */
export function permissionsOf({ member, membership }: Asking): Permission[] {
  return ['use', ...(membership.role === 'admin' ? (['administer'] as const) : []), ...(member.operator ? (['operate'] as const) : [])];
}

/** Whether who asks may do what needs this permission. */
export function mayDo(asking: Asking, needed: Permission): Verdict<true> {
  if (permissionsOf(asking).includes(needed)) return accept(true);
  return refuse('forbidden', needed === 'operate' ? 'auth.operatorOnly' : 'auth.adminOnly');
}
