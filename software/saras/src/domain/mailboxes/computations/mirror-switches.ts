// What the manager of a mailbox gives of its switches (decision 0091), as they may be kept: a switch is on when it is said to be.
// A switch is on only where saras may change the mailbox: a Gmail mailbox, once Google granted it. An IMAP mailbox that
// archives, or puts back what it archived, names the folder it archives in, which is not the one watched.
import type { AccountKind } from '../../model/mailbox.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';

/** The switches as a manager gives them, and the folder an IMAP mailbox archives in. */
export interface MirrorGiven {
  read?: unknown;
  archive?: unknown;
  back?: unknown;
  archiveFolder?: unknown;
}

/** The three switches: on where they are said to be, off otherwise. */
export interface Switches {
  read: boolean;
  archive: boolean;
  back: boolean;
}

export const switchesGiven = ({ read, archive, back }: MirrorGiven): Switches => ({ read: read === true, archive: archive === true, back: back === true });

/** Whether any switch is on. */
export const anyOn = ({ read, archive, back }: Switches): boolean => read || archive || back;

/** Whether saras may change the mailbox: as it was said, or, where a server of a previous version connected it, by its kind. */
export const mayChange = ({ may_change, kind }: { may_change: boolean | null; kind: AccountKind }): boolean => may_change ?? kind !== 'google';

/** A switch is on only where saras may change the mailbox. */
export const mayMirror = (mayChange: boolean, switches: Switches): Verdict<true> =>
  !mayChange && anyOn(switches) ? refuse('forbidden', 'mailboxes.mirrorNotAllowed') : accept(true);

/** Whether the mailbox must name the folder it archives in: an IMAP mailbox that archives, or puts back what it archived. */
export const namesArchiveFolder = (kind: AccountKind, { archive, back }: Switches): boolean => kind === 'imap' && (archive || back);

/** The folder it archives in is not the one it watches: it would move nothing. */
export const archiveAway = (folder: string, watched: string | null): Verdict<string> =>
  folder === watched ? refuse('invalid', 'mailboxes.archiveIsWatched') : accept(folder);
