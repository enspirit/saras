// Emails as the server keeps them: one email in full, and what is done to several at once.
import type { Address, EmailWithItsReply, EmailStatus, Selection, SelectionDone } from '../../shared/email.ts';
import type { KnownAddresses } from '../../shared/known-addresses.ts';
import { readAhead } from '../ahead.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';

/** BulkMoveEmail: which emails travel in the body, ticked or as a view, never in the address. */
export const correctSelection = operation({ name: 'BulkMoveEmail', call: (selection: Selection, status: EmailStatus) => api<SelectionDone>('POST', '/emails/selection/status', { selection, status }) });

/** SetAttributeOfSelection; `value` null takes the value away. */
export const setOnSelection = operation({ name: 'SetAttributeOfSelection', call: (selection: Selection, key: string, value: string | null) => api<SelectionDone>('POST', `/emails/selection/attributes/${encodeURIComponent(key)}`, { selection, value }) });

const email = readAhead((id: number) => api<EmailWithItsReply>('GET', `/emails/${id}`));

/** One email in full, with its reply. */
export const readEmail: (id: number) => Promise<EmailWithItsReply> = email.read;

/** The same, asked ahead of the page that will show it (../ahead.ts). */
export const emailAhead: (id: number) => Promise<EmailWithItsReply> = email.ahead;

/** MarkEmailsRead: emails read, those unfolded on the screen, or one to be read again (decision 0112). */
export const markEmailsRead = operation({ name: 'MarkEmailsRead', call: (ids: number[], read: boolean) => api('PUT', '/emails/read', { ids, read }) });

/** ListKnownAddresses: the addresses met in the emails the member may see that hold what was typed in a line of recipients. */
export const knownAddresses = async (typed: string): Promise<Address[]> =>
  (await api<KnownAddresses>('GET', `/addresses?search=${encodeURIComponent(typed.slice(0, 200))}`)).addresses;
