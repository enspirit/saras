// Replying: the three kinds of AI help, sending, taking back or hurrying what was sent, keeping as a draft and dropping it, attaching a file and taking one away. One function per
// operation of tests/operations.
import type { FileAttached, FileInBase64 } from '../../shared/file-to-send.ts';
import type { Proposal, ReplyLeaving } from '../../shared/reply.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';

/** A reply as it is sent or saved: what was written, to whom, and the proposal it started from. */
export interface ReplyToHandOver {
  proposalId: number | undefined;
  html: string;
  to: string[];
  cc: string[];
  /** Who gets a blind copy: no other recipient sees them. */
  bcc: string[];
}

/** Where help is asked: for the reply to an email, or for a new email, which answers none (`null`). */
const assistAt = (emailId: number | null): string => (emailId === null ? '/new-email/assist' : `/emails/${emailId}/assist`);

export const checkTypos = operation({ name: 'CheckTypos', call: (emailId: number | null, html: string) => api<Proposal>('POST', assistAt(emailId), { action: 'typos', html }) });
export const improveStyle = operation({ name: 'ImproveStyle', call: (emailId: number | null, html: string) => api<Proposal>('POST', assistAt(emailId), { action: 'style', html }) });
export const writeWithPrompt = operation({ name: 'WriteWithPrompt', call: (emailId: number, html: string, promptId: number) => api<Proposal>('POST', `/emails/${emailId}/assist`, { action: 'prompt', html, promptId }) });
export const sendReply = operation({ name: 'SendReply', call: (emailId: number, reply: ReplyToHandOver) => api<ReplyLeaving>('POST', `/emails/${emailId}/send`, reply) });
export const undoSendReply = operation({ name: 'UndoSendReply', call: (emailId: number) => api('POST', `/emails/${emailId}/undo-send`) });
export const sendReplyNow = operation({ name: 'SendReplyNow', call: (emailId: number) => api('POST', `/emails/${emailId}/send-now`) });
export const saveReplyAsDraft = operation({ name: 'SaveReplyAsDraft', call: (emailId: number, reply: ReplyToHandOver) => api('POST', `/emails/${emailId}/save-as-draft`, reply) });
export const discardDraft = operation({ name: 'DiscardDraft', call: (emailId: number) => api('POST', `/emails/${emailId}/discard-draft`) });
export const attachFileToReply = operation({ name: 'AttachFileToReply', call: (emailId: number, file: FileInBase64) => api<FileAttached>('POST', `/emails/${emailId}/attach-file`, file) });
export const removeFileFromReply = operation({ name: 'RemoveFileFromReply', call: (emailId: number, fileId: number) => api('POST', `/emails/${emailId}/remove-file`, { fileId }) });
