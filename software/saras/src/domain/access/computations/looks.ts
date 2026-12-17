// Pure: when a member last looked, and what a look changes (decisions 0083, 0106). Of a member in an
// organisation is kept when they last looked at saras, whichever board it was, and the moment their
// last visit ended: what every board highlights by default is what changed since then. A visit ends
// once the member was away half an hour or more.

/** A look: when the member last looked, and when the visit before this one ended, none during the first. */
export interface Look {
  at: string;
  since: string | null;
}

/** How long a member is away before they are taken as coming back, in milliseconds. */
export const AWAY = 30 * 60_000;

/**
 * A look now. `seen`, the member says they have seen everything: the last visit ends now. Otherwise it ends when they looked before,
 * once they come back after a while away, or when no visit ended yet; under that, it stays what it was.
 */
export function looked(before: Look | undefined, now: Date, seen = false): Look {
  const at = now.toISOString();
  if (seen) return { at, since: at };
  if (!before) return { at, since: null };
  const back = now.getTime() - Date.parse(before.at) >= AWAY;
  return { at, since: back || !before.since ? before.at : before.since };
}

/** The moment the boards highlight from, were the member to look now: what the menu counts. None before any visit ended. */
export const momentOf = (look: Look | undefined, now: Date): string | null => (look ? looked(look, now).since : null);
