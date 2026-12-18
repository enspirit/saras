// A mailbox: how it is kept, the credentials that reach it, and what every kind of mailbox knows how to do.
import type { MailFolder, MailboxKind as AccountKind } from '../../../shared/mailbox.ts';
import type { Email, IncomingEmail, ThreadHeaders } from './email.ts';
import type { OutgoingNewEmail } from './new-email.ts';
import type { OutgoingReply } from './reply.ts';

/** How a mailbox is reached; a folder of one that can be watched, identified as the provider does (IMAP path, Gmail label id, Graph folder id). */
export type { MailFolder, MailboxKind as AccountKind } from '../../../shared/mailbox.ts';
export type OAuthKind = 'google' | 'microsoft';

export interface AccountRow {
  id: number;
  org_id: number;
  /** Who connected it. For a personal mailbox, also the only one who uses it. */
  user_id: number;
  /** A shared mailbox (contact@, info@…) is used by every member of the organisation. */
  shared: boolean;
  kind: AccountKind;
  email: string;
  display_name: string;
  /** Credentials, sealed by the vault. */
  config_enc: string;
  /** The one folder watched, by its provider id. Null until the user has chosen it. */
  folder: string | null;
  folder_name: string;
  /** How many days back it is fetched; null for what the server is set up for. */
  fetch_days: number | null;
  /** Only what is unread in the mailbox is fetched. */
  unread_only: boolean;
  last_sync_at: Date | null;
  last_error: string | null;
  /** Until when its host is not to be asked: something is left to come, or the host said stop. Null when it may be asked now. */
  fetch_after: Date | null;
  /** The folder an IMAP mailbox archives in, when a rule asks it to (decision 0098); null until its manager names one, and for the other kinds, which have their own. */
  archive_folder: string | null;
  /** Whether the access saras holds lets it change the mailbox: always, but through Google once it granted gmail.modify. Null where a
   * server of a previous version connected it, which said nothing: its kind decides (`mayChange`). */
  may_change: boolean | null;
  created_at: Date;
}

/** What identifies the sender of a reply: enough of an account to build the From header. */
export type Sender = Pick<AccountRow, 'email' | 'display_name'>;

export interface ServerCredentials {
  host: string;
  port: number;
  /** TLS from the first byte (ports 993 / 465); otherwise STARTTLS. */
  secure: boolean;
  user: string;
  pass: string;
}

export interface ImapCredentials {
  imap: ServerCredentials;
  smtp: ServerCredentials;
}

export interface OAuthTokens {
  accessToken: string;
  refreshToken: string | null;
  /** Epoch milliseconds. */
  expiresAt: number;
}

/** What is read of a folder: no further back than a date, only what is unread when the mailbox says so, and with what says the thread of each message where saras chooses by it. */
export interface Window {
  since: Date;
  unreadOnly: boolean;
  /** The folder is the one the mailbox keeps what it sent in. */
  sent: boolean;
}

/**
 * What a folder holds one way from a place, by identifier, in the order it is to be brought: after a mark, the oldest first; before
 * a cursor, the most recent first. No message is read to say it (decision 0061).
 */
export interface Listing {
  ids: string[];
  /**
   * Where the mark stands, or the cursor, once every message listed is known. Of a cursor, null when nothing is behind them any more.
   * Of a mark, null when the host cannot list from it (the folder is not the one it was, or too much entered it): the folder is then
   * read backward from its top.
   */
  end: string | null;
  /** How many messages the host holds further that way, beyond those listed: 1 where it only says that there are some. */
  more: number;
  /** Of a mark with no end: more entered the folder since than the host lists, which is not the folder having changed. */
  over?: boolean;
}

/** What a host handed over of the messages asked for, and until when it is not to be asked again when it said stop before the last. */
export interface Handed {
  emails: IncomingEmail[];
  wait: Date | null;
  /** How many of the messages asked for the host failed to hand over, without saying stop: not those that are gone. */
  missed?: number;
}

/**
 * A mailbox being read, for the time of one fetch: the same two steps whatever its kind. It says what a folder holds, lightly; then
 * hands over the messages it is asked for, in one go. What is kept already is saras's to know, between the two.
 */
export interface Reader {
  /**
   * Whether what its mark sees is exact, or was held against the real host: a UID is; a time is not until the protocol of decision 0061
   * was run for its host. A folder of a mailbox that is not is read again from its top every hour, and not every day.
   */
  proven: boolean;
  /** The folder the mailbox keeps what it sent in, when it has one. */
  sentFolder(): Promise<string | null>;
  /** The top of a folder as it is now: a mark everything it holds is under, and a cursor everything it holds is before. */
  top(folder: string): Promise<string>;
  listSince(folder: string, mark: string, window: Window): Promise<Listing>;
  listBefore(folder: string, cursor: string, window: Window): Promise<Listing>;
  /**
   * Of a folder, the messages some emails answer: those that have one of these Message-IDs, or are of one of these threads of the
   * host, by identifier, in one question. A few at most are asked for (decision 0061).
   */
  listAnswered(folder: string, answered: { messages: string[]; threads: string[] }, window: Window): Promise<string[]>;
  /** What says the thread of messages just listed, before any is read. */
  threadsOf(folder: string, ids: string[]): Promise<ThreadHeaders[]>;
  /** These messages, whole. */
  read(folder: string, ids: string[]): Promise<Handed>;
}

/** What a sent reply carries: its Message-ID, and its identifier at the provider when the provider says it. */
export interface SentAs {
  messageId: string;
  providerId?: string;
  /** The thread its host put it in, when the host has threads of its own: the answers to it arrive in that one. */
  threadId?: string;
}

/** A file attached to an email, as the mailbox hands it over when asked: read, sent to who asked, and not kept. */
export interface AttachedFile {
  name: string;
  type: string;
  content: Buffer;
}

/**
 * A file of a message, asked for by its place among those the email lists, from 0; or by the
 * Content-ID its HTML names it with (`cid:`), without its angle brackets.
 */
export type FileWanted = { place: number } | { contentId: string };

/** What every kind of mailbox knows how to do. */
export interface MailProvider {
  /** Throws when the credentials do not work. */
  verify(): Promise<void>;
  /** The folders that can be watched, the inbox first. */
  listFolders(): Promise<MailFolder[]>;
  /** Reads the mailbox for the time of `fn`: over IMAP, on one connection. */
  reading<T>(fn: (reader: Reader) => Promise<T>): Promise<T>;
  /** Sends the reply, and tells what the sent message carries: the mailbox gives it back with the same, in the folder it keeps what it sent in. */
  send(reply: OutgoingReply): Promise<SentAs>;
  /** Sends an email that answers none, and tells what the sent message carries, the thread of the host with it (decision 0072). */
  begin(email: OutgoingNewEmail): Promise<SentAs>;
  /**
   * Files of an email, read again from the mailbox in one reading of its message, each in the
   * place it was asked: null where the mailbox no longer has the message, or the message no such
   * file. Absent for a kind of mailbox that does not hand files over yet.
   */
  files?(email: Pick<Email, 'providerId' | 'folder'>, wanted: FileWanted[]): Promise<(AttachedFile | null)[]>;
  /**
   * Does to the messages of threads what their moves ask (decision 0098), on one connection, and says where those it moved are now:
   * a host numbers a message anew when it moves it, and saras must know it by that number to read its files and answer it.
   */
  change?(moves: MailboxChange[]): Promise<Relocated[]>;
}

/** The code of the failure that says the folder a mailbox archives in is gone (decision 0098). */
export const ARCHIVE_FOLDER_GONE = 'ARCHIVE_FOLDER_GONE';

/** A message a move put elsewhere: its Message-ID, the number the host gives it now, and the folder it is in. */
export interface Relocated {
  messageId: string;
  providerId: string;
  folder: string;
}

/**
 * What a mailbox is asked: the messages of a thread, by their Message-ID, marked read, archived, put back in the folder watched,
 * from the folder it archives in, or put in its bin, from either (decision 0100): nothing is erased. A message the mailbox no longer
 * has is passed.
 */
export interface MailboxChange {
  /** The Message-IDs of the emails, which IMAP and Graph find them by; and the numbers the host gave them, which Gmail is asked by (decision 0111). */
  messageIds: string[];
  providerIds: string[];
  read: boolean;
  archive: boolean;
  back: boolean;
  trash: boolean;
  /** The folder watched, by its provider id. */
  watched: string;
  /** The folder an IMAP mailbox archives in; null where the mailbox has its own. */
  archiveFolder: string | null;
}
