// A new email, as it is kept while it is written and as it is handed to a mailbox.
import type { NewEmailMode } from '../../../shared/new-email.ts';
import type { OutgoingFile } from './file-to-send.ts';
import type { StepKey } from '../../../shared/workflow.ts';

/** A new email as it is kept while it is written, in `new_emails`. */
export interface NewEmailRow {
  id: number;
  org_id: number;
  user_id: number;
  account_id: number;
  subject: string;
  html: string;
  to_json: string;
  cc_json: string;
  bcc_json: string;
  /** The step its thread begins in. */
  status: StepKey;
  mode: NewEmailMode;
  saved_at: Date;
  leaves_at: Date | null;
  message_id: string | null;
  handed_at: Date | null;
  not_sent: string | null;
  /** The values its thread begins with, as a thread keeps its own. */
  attributes_json: string;
  /** The email it forwards, whose files leave with it, read from the mailbox as it is handed over (decision 0154); none, of most. */
  forwards_email_id: number | null;
}

/** A new email as a member gives it, to send or to keep as a draft. */
export interface NewEmailGiven {
  /** The number of the draft it is, when it was begun already. */
  id?: unknown;
  mailboxId: unknown;
  subject: string;
  html: unknown;
  to: string[];
  cc: string[];
  bcc: string[];
  /** The step its thread begins in: the first of the workflow when none is said. */
  step: unknown;
  /** The values its thread begins with, by the key of each attribute. */
  attributes: unknown;
}

/** A new email ready to leave: it answers nothing, and carries the Message-ID its thread will be known by. */
export interface OutgoingNewEmail {
  subject: string;
  to: string[];
  cc: string[];
  /** Who receives it without the others knowing: no header of what they receive names them. */
  bcc: string[];
  /** The email as sanitised HTML; its plain-text form is derived from it. */
  html: string;
  messageId: string;
  /** The files it carries. */
  files: OutgoingFile[];
}
