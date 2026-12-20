// What a board does when the application comes back to the front after a while: a phone puts an
// installed application to sleep with its timers, so a board left open there would show the threads
// of when it was left. One read a while ago is read again as the member comes back; a page that is
// not a board says nothing, and nothing is read.

/** How long a board stays as it was read: no longer than a kanban, which reads itself again as often (board-kanban.ts). */
export const A_WHILE = 60_000;

/** The board on screen: when it was read, and how it is read again without what the member is doing being lost. */
interface Shown {
  readAt: () => number;
  again: () => void;
}

let shown: Shown | null = null;

/** Said by the board on screen once it is shown: what follows is when it was read, and how to read it again. */
export const onComingBack = (readAt: () => number, again: () => void): void => void (shown = { readAt, again });

/** Said before any page is shown: the board shown before is no longer the one on screen. */
export const leftTheBoard = (): void => void (shown = null);

/** Whether a board read at `readAt` is read again as the member comes back at `now`. */
export const isOld = (readAt: number, now: number): boolean => now - readAt >= A_WHILE;

/** The application is in front again: the board on screen, when one is and it was read a while ago, is read again. */
export function cameBack(now = Date.now()): void {
  if (shown && isOld(shown.readAt(), now)) shown.again();
}
