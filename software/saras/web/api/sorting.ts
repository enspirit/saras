// Sorting: the decisions a member takes about an email.
// One function per operation of tests/operations.
import { api } from '../api.ts';

export const markNoReplyNeeded = (id: number): Promise<unknown> => api('POST', `/emails/${id}/status`, { status: 'none' });
export const ignoreEmail = (id: number): Promise<unknown> => api('POST', `/emails/${id}/status`, { status: 'ignored' });
/** Where a member marks an email, by the status it takes: one of the values of "Stands in", named by the status the server keeps. */
export const markEmail = (id: number, standing: string): Promise<unknown> => api('POST', `/emails/${id}/status`, { status: standing });
export const moveBackToHandle = (id: number): Promise<unknown> => api('POST', `/emails/${id}/status`, { status: 'todo' });
