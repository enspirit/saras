// The marks and the cursors a folder is read from (decision 0061), as a host counts: by UID where
// a mailbox is reached by its servers, by time at Google and Microsoft.

/** How far before its mark a folder is read where the mark is a time: a clock that differs, a message the host shows late. */
export const MARGIN_MS = 4 * 3_600_000;

/** How many identifiers a host is asked for in one list. */
export const PAGE = 500;

/** The moment a reading begins, as the mark it leaves once everything since is known. */
export const momentMark = (): string => new Date().toISOString();

/** Since when a folder is read forward, of a mark that is a time: four hours before it, and never further back than the days the mailbox looks back. */
export function sinceMark(since: Date, mark: string): Date {
  const marked = Date.parse(mark);
  return Number.isNaN(marked) ? since : new Date(Math.max(since.getTime(), marked - MARGIN_MS));
}

/** The UID a mark or a cursor names, when it is of the folder as it is (same UID validity): null otherwise, the folder not being the one it was. */
export function uidMarked(validity: string, mark: string): number | null {
  const [of, uid] = mark.split(':');
  return validity && of === validity && uid !== undefined && /^\d+$/.test(uid) ? Number(uid) : null;
}

export const uidMark = (validity: string, uid: number): string => `${validity}:${uid}`;
