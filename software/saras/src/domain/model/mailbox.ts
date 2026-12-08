// A mailbox: how it is kept, the credentials that reach it, and what every kind of mailbox knows how to do.
import type { MailFolder, MailboxKind as AccountKind } from '../../../shared/mailbox.ts';
import type { Email, IncomingEmail, ThreadHeaders } from './email.ts';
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

export interface ListQuery {
  /** Provider id of the folder to read. */
  folder: string;
  since: Date;
  /** Only the messages not yet read in the mailbox. */
  unreadOnly: boolean;
  limit: number;
  /** Provider ids already stored, not to be fetched again. */
  known: Set<string>;
}

/** What a mailbox hands over when its folder is read: the emails brought in, and how many more it has that a later reading will bring. */
export interface NewEmails {
  emails: IncomingEmail[];
  toCome: number;
}

/** What is asked of the folder a mailbox keeps what it sent in: the messages sent since a date that saras wants, and does not keep yet. */
export interface SentQuery {
  /** The folder watched: when it is the one the mailbox keeps what it sent in, nothing is read of it here, its messages arrive as the others do. */
  watched: string;
  since: Date;
  /** No more messages than this are read in full. */
  limit: number;
  /** Provider ids of the sent messages already kept. */
  known: Set<string>;
  /** Whether saras wants a message, from what says its thread: asked before the message is read in full. */
  wanted: (headers: ThreadHeaders) => boolean;
}

/** The sent messages a mailbox hands over, and the folder they were read from. */
export interface SentEmails {
  folder: string;
  emails: IncomingEmail[];
}

/** What a sent reply carries: its Message-ID, and its identifier at the provider when the provider says it. */
export interface SentAs {
  messageId: string;
  providerId?: string;
}

/** A file attached to an email, as the mailbox hands it over when asked: read, sent to who asked, and not kept. */
export interface AttachedFile {
  name: string;
  type: string;
  content: Buffer;
}

/** What every kind of mailbox knows how to do. */
export interface MailProvider {
  /** Throws when the credentials do not work. */
  verify(): Promise<void>;
  /** The folders that can be watched, the inbox first. */
  listFolders(): Promise<MailFolder[]>;
  /** Emails of a folder that are not in `known` yet: no more than the limit, and how many it left for later. */
  listNew(query: ListQuery): Promise<NewEmails>;
  /** What the mailbox sent, by saras or by a mail client, among what saras wants: nothing when it has no folder for it. */
  listSent(query: SentQuery): Promise<SentEmails>;
  /** Sends the reply, and tells what the sent message carries: the mailbox gives it back with the same, in the folder it keeps what it sent in. */
  send(reply: OutgoingReply): Promise<SentAs>;
  /**
   * The nth file attached to an email, read again from the mailbox; null when the mailbox no
   * longer has the message, or the message no such file. Absent for a kind of mailbox that
   * does not hand files over yet.
   */
  attachment?(email: Pick<Email, 'providerId' | 'folder'>, index: number): Promise<AttachedFile | null>;
  /** Files the reply in the mailbox's drafts instead of sending it. */
  saveDraft(reply: OutgoingReply): Promise<unknown>;
}
