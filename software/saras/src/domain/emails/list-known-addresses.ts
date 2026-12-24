// ListKnownAddresses — observation: the addresses a member has met in the emails they may see that hold what they typed, as a
// line of recipients offers them.
import type { KnownAddresses } from '../../../shared/known-addresses.ts';
import { operation } from '../operation.ts';
import { addressesMet } from './state/known-addresses.ts';
import type { Actor } from '../world.ts';

/** How many addresses are offered at once: a list under a field, not a directory. */
const OFFERED = 8;

export const listKnownAddresses = operation({
  name: 'ListKnownAddresses',
  call: async ({ db }, actor: Actor, search: unknown): Promise<KnownAddresses> => {
    const typed = typeof search === 'string' ? search.trim() : '';
    return { addresses: typed ? await addressesMet(db, actor, typed, OFFERED) : [] };
  },
});
