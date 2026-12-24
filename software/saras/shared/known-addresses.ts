// The addresses a line of recipients offers.
import type { Address } from './email.ts';

/** The addresses a member has met in the emails they may see that hold what they typed: those a line of recipients offers. */
export interface KnownAddresses {
  addresses: Address[];
}
