// Pure: what a fetch decides of a folder it reads two ways, forward from its mark and backward
// behind it, and of when its host may be asked again (decision 0061).

/** What saras knows of a folder: its mark, what is left behind (null once nothing is), and when the reading backward last started from its top. */
export interface FolderKnown {
  mark: string;
  behind: string | null;
  wholeAt: Date;
}

/** How long a folder goes without being read backward from its top again: what a mark cannot see is brought within that time. */
export const WHOLE_EVERY_MS = 86_400_000;
/** The same, of a mailbox whose mark is not proven to see everything that enters a folder: an hour, until it is. */
export const UNPROVEN_EVERY_MS = 3_600_000;
/** How long saras leaves between two fetches of a mailbox of which something is left to come: fifty emails a minute at most. */
export const PAUSE_MS = 60_000;
/** How many lists of what is behind a fetch asks for at most: a window too large for them is listed over several fetches. */
export const PAGES = 4;

/** Who has a mailbox fetched: the software; a member, whom the minute saras leaves between two fetches does not hold; or a member who has its folders read from their top (decision 0065). */
export type By = 'software' | 'member' | 'top';

/** Why the reading backward of a folder may start again from its top, besides the day that passed: never because a member has the mailbox fetched (decision 0065). */
export interface Again {
  /** A member has the folders of the mailbox read from their top: FetchMailboxFromTheTop. */
  top: boolean;
  /** The folder is the one watched, of a mailbox that fetches only what is unread: its host filters, at every fetch. */
  always: boolean;
  /** The folder is the one of what was sent, and what is wanted of it may have changed. */
  wanted: boolean;
  /** What the mark of the mailbox sees is exact, or proven. */
  proven: boolean;
  now: number;
}

/** Whether the reading backward of a folder starts again from its top. */
export const startsAgain = (known: Pick<FolderKnown, 'wholeAt'>, { top, always, wanted, proven, now }: Again): boolean =>
  top || always || wanted || now - known.wholeAt.getTime() >= (proven ? WHOLE_EVERY_MS : UNPROVEN_EVERY_MS);

/** Of what a host listed, what is to be read: what is not kept, in its order, as many as the fetch may still bring; and how many that leaves. */
export function toRead(listed: string[], kept: Set<string>, budget: number): { ids: string[]; left: number } {
  const unknown = listed.filter((id) => !kept.has(id));
  const ids = unknown.slice(0, Math.max(budget, 0));
  return { ids, left: unknown.length - ids.length };
}

/** Until when a mailbox's host is not to be asked, after a fetch: the time it said when it said stop, a minute when emails are left to come, else at once. */
export const askedAgainAt = ({ wait, toCome, now }: { wait: Date | null; toCome: number; now: number }): Date | null =>
  wait ?? (toCome > 0 ? new Date(now + PAUSE_MS) : null);

/**
 * Until when a fetch is held, if it is: what the software does on its own waits for the time kept with the mailbox, whatever set
 * it; a member who asks is not held by the minute saras gives itself, and is by the stop of the host.
 */
export const heldUntil = (mailbox: { fetch_after: Date | null }, { asked, hostSaidStop, now }: { asked: boolean; hostSaidStop: boolean; now: number }): Date | null =>
  mailbox.fetch_after && mailbox.fetch_after.getTime() > now && (!asked || hostSaidStop) ? mailbox.fetch_after : null;
