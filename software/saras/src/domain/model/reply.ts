// A proposal the AI wrote, and a reply: sent from the mailbox, or kept as a draft.
import type { Assistance } from '../../../shared/reply.ts';
import type { Email } from './email.ts';

export type { ReplyMode } from '../../../shared/reply.ts';
/** The kind of help a proposal came from. */
export type AssistAction = Assistance;

/** A proposal as it is kept, in `proposals`. */
export interface ProposalRow {
  id: number;
  email_id: number;
  /** What the LLM was asked to do. Null for a proposal made before assistance had kinds: then `ai_text` is plain text. */
  action: AssistAction | null;
  prompt_id: number | null;
  model: string;
  instructions: string;
  ai_text: string;
  created_at: Date;
  /** When a member discarded what waited for its email: it is no longer put forward. */
  set_aside_at: Date | null;
}

/** A reply ready to leave: the stored email it answers, its recipients, and the user's text. */
export interface OutgoingReply {
  email: Email;
  to: string[];
  cc: string[];
  /** Who receives it without the others knowing: no header of what they receive names them. */
  bcc: string[];
  /** The reply as sanitised HTML; its plain-text form is derived from it. */
  html: string;
  /** Language of the line introducing the quoted original. */
  language: string;
  /** The Message-ID the reply carries: the mailbox keeps it, and the email kept for a sent reply has it. */
  messageId: string;
}

/** A reply as a member gives it, to send or to keep as a draft. */
export interface ReplyRequest {
  emailId: unknown;
  html: unknown;
  to: string[];
  cc: string[];
  bcc: string[];
  /** The proposal the reply started from, when there was one. */
  proposalId: number;
  /** The step the member puts the thread in as they send ("Send and mark as…"); nothing when they say none: the thread then stands where it stood. */
  markAs?: unknown;
}
