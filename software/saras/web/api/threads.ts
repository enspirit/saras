// Threads as the server keeps them: a box's threads, each shown by its newest email, and the
// emails exchanged in one of them.
import type { Box, EmailSummary, ThreadsOfBox } from '../../shared/email.ts';
import { api } from '../api.ts';

/** A box, or every box, as searched: its threads, most recent first. */
export const readThreads = (box: Box | 'all', search = ''): Promise<ThreadsOfBox> => api<ThreadsOfBox>('GET', `/threads?box=${box}${search ? `&search=${encodeURIComponent(search)}` : ''}`);

/** The emails exchanged in one thread, the oldest first. */
export const readThread = (id: number): Promise<EmailSummary[]> => api<EmailSummary[]>('GET', `/threads/${id}`);
