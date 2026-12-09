// A proposal the AI wrote for an email, and a reply to it: sent from the mailbox, or kept in saras as a draft.

/** The three kinds of help: check typos, improve style, write with a prompt. */
export const ASSISTANCE = ['typos', 'style', 'prompt'] as const;
export type Assistance = (typeof ASSISTANCE)[number];

/** Where a reply is: sent from the mailbox, or a draft that waits in saras for a member to finish and send it. */
export type ReplyMode = 'sent' | 'draft';

/** A proposal: the result of one kind of help. */
export interface Proposal {
  id: number;
  action: Assistance;
  promptId: number | null;
  model: string;
  /** The proposed reply, as HTML. */
  html: string;
  /** Who served the model, when the proposal was just written. */
  provider?: string | null;
}

/** A reply to an email: the one sent, or the draft kept. */
export interface Reply {
  finalText: string;
  /** The reply as rich text; empty for one handed over before replies were rich text. */
  finalHtml: string;
  /** Whether the member changed the proposal. */
  wasEdited: boolean;
  mode: ReplyMode;
  to: string[];
  cc: string[];
  /** Who gets a blind copy: the others are not told. */
  bcc: string[];
  /** When it was sent; of a draft, when it was last saved. */
  sentAt: string;
  /** Who replied: in a shared mailbox, not necessarily the reader. Their address, and their name when they gave one. */
  by: string | null;
  byName: string | null;
}

/** What sending a reply, or saving it as a draft, tells back. */
export interface HandedOver {
  ok: true;
  wasEdited: boolean;
}
