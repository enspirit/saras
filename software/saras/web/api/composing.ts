// Composing: an email that answers none, kept as a draft as it is written, sent, taken back or hurried, and dropped. One function per
// operation of tests/operations.
import type { NewEmail, NewEmailLeaving, NewEmailLeft, NewEmailTold } from '../../shared/new-email.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';

/** A new email as it is sent or saved: from which mailbox, what was written, to whom, and the step its thread begins in. */
export interface NewEmailWritten {
  mailboxId: number;
  subject: string;
  html: string;
  to: string[];
  cc: string[];
  /** Who gets a blind copy: no other recipient sees them. */
  bcc: string[];
  step: string;
}

/** The new email the member is writing: none when they write none. */
export const readNewEmail = async (): Promise<NewEmail | null> => (await api<NewEmailTold>('GET', '/new-email')).newEmail;

export const saveNewEmailAsDraft = operation({ name: 'SaveNewEmailAsDraft', call: (written: NewEmailWritten) => api('POST', '/new-email/save-as-draft', written) });
export const sendNewEmail = operation({ name: 'SendNewEmail', call: (written: NewEmailWritten) => api<NewEmailLeaving>('POST', '/new-email/send', written) });
export const undoSendNewEmail = operation({ name: 'UndoSendNewEmail', call: () => api('POST', '/new-email/undo-send') });
export const sendNewEmailNow = operation({ name: 'SendNewEmailNow', call: () => api<NewEmailLeft>('POST', '/new-email/send-now') });
export const discardNewEmail = operation({ name: 'DiscardNewEmail', call: () => api('POST', '/new-email/discard') });
