// An email, as it arrives from a mailbox and as saras keeps it.
import type { Address, Attachment, EmailStatus } from '../../../shared/email.ts';

export type { Address, Attachment, EmailStatus } from '../../../shared/email.ts';

/** The few headers that tell automated mail, kept with the email: its List-* headers make it a newsletter (decision 0090). */
export interface MailHeaders {
  listUnsubscribe?: string;
  listId?: string;
  autoSubmitted?: string;
  precedence?: string;
}

/** An email as a mail provider hands it over, before it is stored. */
export interface IncomingEmail {
  /** Identifier of the message at the provider (IMAP "uidvalidity:uid", Gmail or Graph id). */
  providerId: string;
  messageId: string | null;
  threadId: string | null;
  /** Space-separated Message-IDs of the References header. */
  refs: string;
  /** The Message-ID of the email it answers, from In-Reply-To; empty when none. */
  inReplyTo: string;
  fromName: string;
  fromAddr: string;
  replyTo: string;
  to: Address[];
  cc: Address[];
  /** Who got a blind copy, where the message says so: the mailbox's own copy of what it sent. */
  bcc: Address[];
  subject: string;
  /** ISO 8601. */
  date: string;
  bodyText: string;
  /** Its HTML as it was written, when it has one: shown rebuilt (tooling/received-html.ts), never sent to the LLM. */
  bodyHtml: string;
  attachments: Attachment[];
  headers: MailHeaders;
  /** Whether the mailbox has it read, as it said when it handed it over: unread where it says nothing (decision 0112). */
  read?: boolean;
}

/** What says which thread an email is in: what its provider and its headers give. */
export type ThreadHeaders = Pick<IncomingEmail, 'providerId' | 'messageId' | 'threadId' | 'refs' | 'inReplyTo'>;

/** An email once stored. */
export interface Email extends Omit<IncomingEmail, 'headers' | 'inReplyTo'> {
  id: number;
  accountId: number;
  /** The folder it was fetched from. */
  folder: string;
  /** Where its thread stands, and the thread itself. */
  status: EmailStatus;
  thread: number;
  /** Whether it was sent from the mailbox rather than received. */
  sent: boolean;
}

export interface EmailRow {
  id: number;
  account_id: number;
  folder: string;
  provider_id: string;
  message_id: string | null;
  thread_id: string | null;
  refs: string;
  in_reply_to: string;
  from_name: string;
  from_addr: string;
  reply_to: string;
  to_json: string;
  cc_json: string;
  bcc_json: string;
  subject: string;
  date: Date;
  body_text: string;
  body_html: string;
  attachments_json: string;
  /** Whether it was sent from the mailbox (by saras, or fetched from the folder the mailbox keeps what it sent in) rather than received. */
  sent: boolean;
  /** The thread the email belongs to. */
  thread_ref: number;
  /** The thread it came with, when that one was merged into the thread it belongs to (decision 0157). */
  merged_from: number | null;
  /** Where its thread stands: not a column of `emails`, but of `threads`, which the queries of an email join (state/emails.ts). */
  status: EmailStatus;
  /** The rule that put its thread where it stands, by its kind; none once a member moved it, or when nothing did (decision 0071). */
  status_rule: string | null;
  /** The values its thread has for the organisation's own attributes, by the key of each: a column of `threads`, as where it stands. */
  attributes_json: string;
  /** The few headers that tell automated mail, as fetched; '{}' for an email fetched before they were kept, or sent from saras. Its List-* headers make it a newsletter, which a sorting line may speak of (decisions 0043, 0090). */
  headers_json: string;
  /** Whether it is read: as its mailbox had it when it was fetched, then as a member marked it, which its mailbox is told (decision 0112). What the mailbox sent is. */
  read: boolean;
  created_at: Date;
}
