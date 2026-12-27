// Pure: who may do what. Each route says the one permission it needs; whoever asks, by a session or by a key, has those
// said here, and nothing else decides (decision 0161). A key has none it is not given here: a route is shut to it until it says otherwise.
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import type { Actor } from '../../world.ts';

/**
 * What is to be had to be let through: to read conversations, to propose a reply to one, to set the value one has for an attribute;
 * to use saras as oneself, which is all the rest a member does; to administer the organisation; to operate the installation.
 */
export type Permission = 'read' | 'propose' | 'setValues' | 'use' | 'administer' | 'operate';

/** Of who asks, what their permissions are read from. */
export type Asking = { member: Pick<Actor['member'], 'operator'>; membership: Pick<Actor['membership'], 'role'>; key?: Pick<NonNullable<Actor['key']>, 'settable'> };

/** What a key lets do, whatever its member may: setting values, when it names some. */
const OF_KEY = ({ settable }: { settable: string[] }): Permission[] => ['read', 'propose', ...(settable.length ? (['setValues'] as const) : [])];

const OF_MEMBER: Permission[] = ['read', 'propose', 'setValues', 'use'];

/** The permissions of who asks. */
export function permissionsOf({ member, membership, key }: Asking): Permission[] {
  if (key) return OF_KEY(key);
  return [...OF_MEMBER, ...(membership.role === 'admin' ? (['administer'] as const) : []), ...(member.operator ? (['operate'] as const) : [])];
}

/** Whether who asks may do what needs this permission. */
export function mayDo(asking: Asking, needed: Permission): Verdict<true> {
  if (permissionsOf(asking).includes(needed)) return accept(true);
  if (asking.key) return refuse('forbidden', 'auth.notPermitted');
  return refuse('forbidden', needed === 'operate' ? 'auth.operatorOnly' : 'auth.adminOnly');
}
