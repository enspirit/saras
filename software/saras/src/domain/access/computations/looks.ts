// Pure: where a member looked, and what a look changes (decisions 0083, 0086). A place is the process,
// with the steps it is made of, or a board the member kept; of each is kept when they last looked at
// it, and the moment its last visit ended: what it highlights by default is what changed since then.
// A visit ends once the member was away from the place half an hour or more. A board they never
// looked at goes by the process.

/** The place that is the process and its steps; a board is named by its number. */
export const PROCESS = 'process';

/** A look at a place: when it was last looked at, and when the visit before this one ended, none during the first. */
export interface Look {
  at: string;
  since: string | null;
}

/** The looks of a member in an organisation, by place. */
export type Looks = Record<string, Look>;

/** How long a member is away from a place before they are taken as coming back to it, in milliseconds. */
export const AWAY = 30 * 60_000;

/** How many places are remembered: the most recently looked at. A board deleted is forgotten with those. */
export const PLACES_KEPT = 50;

/**
 * A place looked at now. `seen`, the member says they have seen everything: the last visit ends now. Otherwise it ends when they looked
 * before, once they come back after a while away, or when no visit ended yet; under that, it stays what it was.
 */
export function looked(before: Look | undefined, now: Date, seen = false): Look {
  const at = now.toISOString();
  if (seen) return { at, since: at };
  if (!before) return { at, since: null };
  const back = now.getTime() - Date.parse(before.at) >= AWAY;
  return { at, since: back || !before.since ? before.at : before.since };
}

/** The looks with one more, the most recently looked at kept, and no more of them than are remembered. */
export function withLook(looks: Looks, place: string, look: Look): Looks {
  const all = Object.entries({ ...looks, [place]: look }).sort(([, one], [, other]) => other.at.localeCompare(one.at));
  return Object.fromEntries(all.slice(0, PLACES_KEPT));
}

/** The look a place goes by: its own, or that of the process until the member looked at it once, so that a board new to them highlights what the process does. */
export const lookAt = (looks: Looks, place: string): Look | undefined => looks[place] ?? looks[PROCESS];

/** The moment a place highlights from, were the member to look at it now: what its entry of the menu counts. None before any visit ended. */
export const momentOf = (looks: Looks, place: string, now: Date): string | null => ((look) => (look ? looked(look, now).since : null))(lookAt(looks, place));

/** The place a look names: a board by its number, the process otherwise. */
export const placeOf = (board?: number): string => (board === undefined ? PROCESS : String(board));
