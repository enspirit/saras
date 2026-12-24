// Pure: who an email was sent to, as a sorting line reads it (decision 0159): the addresses of To and of Cc. A blind copy is not of
// them: an email received does not say who got one.
import type { Address } from '../../model/email.ts';

/** What of an email says who it was sent to; not said, nobody. */
export interface SentTo {
  to?: Address[];
  cc?: Address[];
}

export const sentToOf = ({ to = [], cc = [] }: SentTo): string[] => [...to, ...cc].map(({ address }) => address);
