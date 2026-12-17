// Pure: what saras may change of a mailbox, which what becomes of its emails asks (decisions 0098, 0100). It may where the access it holds lets it: a
// Gmail mailbox, once Google granted it. A mailbox reached by its servers names the folder it archives in, which is not the one
// watched; the others have their own.
import type { AccountKind } from '../../model/mailbox.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';

/** Whether saras may change the mailbox: as it was said, or, where a server of a previous version connected it, by its kind. */
export const mayChange = ({ may_change, kind }: { may_change: boolean | null; kind: AccountKind }): boolean => may_change ?? kind !== 'google';

/** Only a mailbox reached by its servers names the folder it archives in: a host has its own. */
export const namesArchiveFolder = (kind: AccountKind): Verdict<true> => (kind === 'imap' ? accept(true) : refuse('invalid', 'mailboxes.archivesOnItsOwn'));

/** The folder it archives in is not the one it watches: it would move nothing. */
export const archiveAway = (folder: string, watched: string | null): Verdict<string> =>
  folder === watched ? refuse('invalid', 'mailboxes.archiveIsWatched') : accept(folder);
