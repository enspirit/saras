// Replying: the three kinds of AI help, sending, taking back or hurrying what was sent, keeping as a draft and dropping it. One function per
// operation of tests/operations.
import type { Proposal, ReplyLeaving } from '../../shared/reply.ts';
import { api } from '../api.ts';

/** A reply as it is sent or saved: what was written, to whom, and the proposal it started from. */
export interface ReplyToHandOver {
  proposalId: number | undefined;
  html: string;
  to: string[];
  cc: string[];
  /** Who gets a blind copy: no other recipient sees them. */
  bcc: string[];
}

export const checkTypos = (emailId: number, html: string): Promise<Proposal> => api<Proposal>('POST', `/emails/${emailId}/assist`, { action: 'typos', html });
export const improveStyle = (emailId: number, html: string): Promise<Proposal> => api<Proposal>('POST', `/emails/${emailId}/assist`, { action: 'style', html });
export const writeWithPrompt = (emailId: number, html: string, promptId: number): Promise<Proposal> =>
  api<Proposal>('POST', `/emails/${emailId}/assist`, { action: 'prompt', html, promptId });
export const sendReply = (emailId: number, reply: ReplyToHandOver): Promise<ReplyLeaving> => api<ReplyLeaving>('POST', `/emails/${emailId}/send`, reply);
export const undoSendReply = (emailId: number): Promise<unknown> => api('POST', `/emails/${emailId}/undo-send`);
export const sendReplyNow = (emailId: number): Promise<unknown> => api('POST', `/emails/${emailId}/send-now`);
export const saveReplyAsDraft = (emailId: number, reply: ReplyToHandOver): Promise<unknown> => api('POST', `/emails/${emailId}/save-as-draft`, reply);
export const discardDraft = (emailId: number): Promise<unknown> => api('POST', `/emails/${emailId}/discard-draft`);
