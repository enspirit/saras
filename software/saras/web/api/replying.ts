// Replying: the three kinds of AI help, sending, and saving as a draft. One function per
// operation of tests/operations.
import type { Proposal } from '../../shared/reply.ts';
import { api } from '../api.ts';

/** A reply as it is sent or saved: what was written, to whom, and why the proposal was changed. */
export interface ReplyToHandOver {
  proposalId: number | undefined;
  html: string;
  to: string[];
  cc: string[];
  changeReason: string;
  /** The value the thread is marked as, once the reply is sent: one of "Stands in", other than replied. */
  markAs?: string;
}

export const checkTypos = (emailId: number, html: string): Promise<Proposal> => api<Proposal>('POST', `/emails/${emailId}/assist`, { action: 'typos', html });
export const improveStyle = (emailId: number, html: string): Promise<Proposal> => api<Proposal>('POST', `/emails/${emailId}/assist`, { action: 'style', html });
export const writeWithPrompt = (emailId: number, html: string, promptId: number): Promise<Proposal> =>
  api<Proposal>('POST', `/emails/${emailId}/assist`, { action: 'prompt', html, promptId });
export const sendReply = (emailId: number, reply: ReplyToHandOver): Promise<unknown> => api('POST', `/emails/${emailId}/send`, reply);
export const saveReplyAsDraft = (emailId: number, reply: ReplyToHandOver): Promise<unknown> => api('POST', `/emails/${emailId}/save-as-draft`, reply);
