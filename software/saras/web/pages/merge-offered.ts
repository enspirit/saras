// Of the conversations read, those another may take (decision 0157), whom each is with, and the email a conversation that took others begins with.
import type { EmailSummary, ThreadSummary } from '../../shared/email.ts';

/** How many conversations the dialog offers at once: it says when there are others, which a search finds. */
export const OFFERED = 20;

/** The email a conversation begins with, which names it: its own, and none that came with another merged into it. */
export const firstOf = (emails: EmailSummary[]): EmailSummary => emails.find((e) => !e.merged) ?? emails[0]!;

type Offered = Pick<ThreadSummary, 'id' | 'mailbox' | 'fromAddr' | 'firstIsOurs' | 'firstTo' | 'date'>;

/** The address a conversation is with: who began it, or the first it went to when we did (doc/7-us-and-them.md). */
const withAddress = ({ firstIsOurs, firstTo: [first], fromAddr }: Offered): string => ((firstIsOurs && first?.address) || fromAddr).toLowerCase();
const domainOf = (address: string): string => address.split('@').pop()!;

/** The conversation that takes another: its thread, its mailbox, and the address it is with. */
export interface Into {
  thread: number;
  mailbox: string;
  they: string;
}

/**
 * Of the threads read, each once, those another may take: of its mailbox, but itself. `same`, those with the same person only; else
 * those with somebody at their domain come first. The most recent first, among those that are alike.
 */
export function mergeable<T extends Offered>(threads: T[], { thread, mailbox, they }: Into, same: boolean): T[] {
  const [address, domain] = [they.toLowerCase(), domainOf(they.toLowerCase())];
  const others = [...new Map(threads.map((t) => [t.id, t])).values()].filter((t) => t.id !== thread && t.mailbox === mailbox && (!same || withAddress(t) === address));
  const near = (t: T): number => Number(domainOf(withAddress(t)) === domain);
  return others.sort((one, other) => near(other) - near(one) || other.date.localeCompare(one.date));
}

/**
 * What is searched for the dialog in the mailbox: what is typed; and what is typed in what the same person wrote too, or, with anyone, in what
 * somebody at their domain did. The server tells the most recent of what it finds: theirs are found however old they are.
 */
export const searchesOf = (typed: string, they: string, same: boolean): string[] => [typed, `${same ? they : `@${domainOf(they)}`} ${typed}`.trim()];
