// Composing: an email that answers none, kept as a draft as it is written, sent, taken back or hurried, and dropped. One function per
// operation of tests/operations.
import type { FileAttached, FileInBase64 } from '../../shared/file-to-send.ts';
import type { ValueOfEmail } from '../../shared/attribute.ts';
import type { NewEmailLeaving, NewEmailLeft, NewEmailTold } from '../../shared/new-email.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';

/** A new email as it is sent or saved: from which mailbox, what was written, to whom, the step its thread begins in and the values it begins with. */
export interface NewEmailWritten {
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

/** The new email the member is writing, none when they write none, and the files that wait to be sent with it. */
export const readNewEmail = (): Promise<NewEmailTold> => api<NewEmailTold>('GET', '/new-email');

export const saveNewEmailAsDraft = operation({ name: 'SaveNewEmailAsDraft', call: (written: NewEmailWritten) => api('POST', '/new-email/save-as-draft', written) });
export const sendNewEmail = operation({ name: 'SendNewEmail', call: (written: NewEmailWritten) => api<NewEmailLeaving>('POST', '/new-email/send', written) });
export const undoSendNewEmail = operation({ name: 'UndoSendNewEmail', call: () => api('POST', '/new-email/undo-send') });
export const sendNewEmailNow = operation({ name: 'SendNewEmailNow', call: () => api<NewEmailLeft>('POST', '/new-email/send-now') });
export const discardNewEmail = operation({ name: 'DiscardNewEmail', call: () => api('POST', '/new-email/discard') });
export const attachFileToNewEmail = operation({ name: 'AttachFileToNewEmail', call: (file: FileInBase64) => api<FileAttached>('POST', '/new-email/attach-file', file) });
export const removeFileFromNewEmail = operation({ name: 'RemoveFileFromNewEmail', call: (fileId: number) => api('POST', '/new-email/remove-file', { fileId }) });
