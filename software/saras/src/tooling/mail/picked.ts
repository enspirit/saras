// Which file of a message is asked for: the one at a place among those the email lists, or the one
// its HTML names by Content-ID. Pure; the same for every kind of mailbox.
import type { FileWanted } from '../../domain/model/mailbox.ts';

/** A Content-ID without its angle brackets, as `cid:` names it. */
export const bareId = (id: string | undefined): string => (id ?? '').trim().replace(/^<|>$/g, '');

export const picked = <T>(files: T[], contentIdOf: (file: T) => string | undefined, wanted: FileWanted): T | undefined =>
  'place' in wanted ? files[wanted.place] : files.find((file) => bareId(contentIdOf(file)) === bareId(wanted.contentId));
