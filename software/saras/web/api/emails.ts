// Emails as the server keeps them: one email in full, and what is done to several at once.
import type { EmailWithItsReply, EmailStatus, Selection, SelectionDone } from '../../shared/email.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';

/** BulkMoveEmail: which emails travel in the body, ticked or as a view, never in the address. */
export const correctSelection = operation({ name: 'BulkMoveEmail', call: (selection: Selection, status: EmailStatus) => api<SelectionDone>('POST', '/emails/selection/status', { selection, status }) });

/** SetAttributeOfSelection; `value` null takes the value away. */
export const setOnSelection = operation({ name: 'SetAttributeOfSelection', call: (selection: Selection, key: string, value: string | null) => api<SelectionDone>('POST', `/emails/selection/attributes/${encodeURIComponent(key)}`, { selection, value }) });
export const readEmail = (id: number): Promise<EmailWithItsReply> => api<EmailWithItsReply>('GET', `/emails/${id}`);
