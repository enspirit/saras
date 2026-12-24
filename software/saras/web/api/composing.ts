// Composing: an email that answers none, kept as a draft as it is written, sent, taken back or hurried, and dropped; a member writes
// several, each named by its number. One function per operation of tests/operations.
import type { FileInBase64, FileOfEmail } from '../../shared/file-to-send.ts';
import type { ValueOfEmail } from '../../shared/attribute.ts';
import type { FileAttachedToNewEmail, NewEmailKept, NewEmailLeaving, NewEmailLeft, NewEmailTold, NewEmailWaiting } from '../../shared/new-email.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';

/** A new email as it is sent or saved: its number once it was kept, from which mailbox, what was written, to whom, the step its thread begins in and the values it begins with. */
export interface NewEmailWritten {
  id?: number;
  mailboxId: number;
  subject: string;
  html: string;
  to: string[];
  cc: string[];
  /** Who gets a blind copy: no other recipient sees them. */
  bcc: string[];
  step: string;
  /** The values its thread begins with, by the key of their attribute: those of the board it is written on (decision 0075). */
  attributes: Record<string, ValueOfEmail>;
}

/** A new email the member is writing, by its number, and the files that wait to be sent with it; once it left, the thread it began. */
export const readNewEmail = (id: number): Promise<NewEmailTold> => api<NewEmailTold>('GET', `/new-emails/${id}`);

/** The new emails the member is writing: what a board shows of them beside its threads. */
export const readNewEmails = async (): Promise<NewEmailWaiting[]> => (await api<{ newEmails: NewEmailWaiting[] }>('GET', '/new-emails')).newEmails;

export const saveNewEmailAsDraft = operation({ name: 'SaveNewEmailAsDraft', call: (written: NewEmailWritten) => api<NewEmailKept>('POST', '/new-email/save-as-draft', written) });
export const sendNewEmail = operation({ name: 'SendNewEmail', call: (written: NewEmailWritten) => api<NewEmailLeaving>('POST', '/new-email/send', written) });
export const undoSendNewEmail = operation({ name: 'UndoSendNewEmail', call: (id: number) => api('POST', '/new-email/undo-send', { id }) });
export const sendNewEmailNow = operation({ name: 'SendNewEmailNow', call: (id: number) => api<NewEmailLeft>('POST', '/new-email/send-now', { id }) });
export const discardNewEmail = operation({ name: 'DiscardNewEmail', call: (id: number) => api('POST', '/new-email/discard', { id }) });
export const attachFileToNewEmail = operation({ name: 'AttachFileToNewEmail', call: (file: FileInBase64 | FileOfEmail, id: number | undefined, where: Pick<NewEmailWritten, 'mailboxId' | 'step' | 'attributes'>) => api<FileAttachedToNewEmail>('POST', '/new-email/attach-file', { ...file, id, ...where }) });
export const removeFileFromNewEmail = operation({ name: 'RemoveFileFromNewEmail', call: (id: number, fileId: number) => api('POST', '/new-email/remove-file', { id, fileId }) });
