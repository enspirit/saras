// A new email: one a member writes that answers none, and so begins a thread once it left (decision 0072).
import type { ValueOfEmail } from './attribute.ts';
import type { FileToSend } from './file-to-send.ts';
import type { StepKey } from './workflow.ts';

/** Where a new email is: a draft its writer keeps, or leaving, sent and not handed to the mailbox yet. */
export type NewEmailMode = 'draft' | 'leaving';

/** The new email a member is writing, as they alone are told it. */
export interface NewEmail {
  /** The mailbox it leaves from. */
  mailboxId: number;
  subject: string;
  /** What it says, as rich text. */
  html: string;
  to: string[];
  cc: string[];
  /** Who gets a blind copy: the others are not told. */
  bcc: string[];
  /** The step its thread begins in. */
  step: StepKey;
  /** The values its thread begins with, for the attributes of the organisation: those of the board it is written from. */
  attributes: Record<string, ValueOfEmail>;
  mode: NewEmailMode;
  /** When it was last kept; of one that is leaving, when it was sent. */
  savedAt: string;
  /** Of one that is leaving: when it leaves. */
  leavesAt: string | null;
  /** Of a draft that was sent and did not leave: why, as a code of the server. */
  notSent: string | null;
}

/** What a member is told when they ask for the new email they write: none when they write none, and the files that wait to be sent with it (decision 0073). */
export interface NewEmailTold {
  newEmail: NewEmail | null;
  files: FileToSend[];
}

/** What sending a new email tells back: it is leaving, and when it leaves. */
export interface NewEmailLeaving {
  ok: true;
  leavesAt: string;
}

/** What having a new email leave now tells back: the email it is, which began its thread. */
export interface NewEmailLeft {
  ok: true;
  emailId: number;
  threadId: number;
}
