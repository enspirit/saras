// Threads as the server keeps them: a box's threads, each shown by its newest email, and the
// emails exchanged in one of them.
import type { LastWord } from '../../shared/board.ts';
import type { Box, EmailSummary, ThreadsOfBox } from '../../shared/email.ts';
import { readAhead } from '../ahead.ts';
import { api } from '../api.ts';

/** A box, or every box, as searched, and of those who wrote last in when that is said: its threads, most recent first. */
export function readThreads(box: Box | 'all', search = '', lastWord?: LastWord): Promise<ThreadsOfBox> {
  const asked = new URLSearchParams({ box, ...(search ? { search } : {}), ...(lastWord ? { lastWord } : {}) });
  return api<ThreadsOfBox>('GET', `/threads?${asked}`);
}

const thread = readAhead((id: number) => api<EmailSummary[]>('GET', `/threads/${id}`));

/** The emails exchanged in one thread, the oldest first. */
export const readThread: (id: number) => Promise<EmailSummary[]> = thread.read;

/** The same, asked ahead of the page that will show the thread (../ahead.ts). */
export const threadAhead: (id: number) => Promise<EmailSummary[]> = thread.ahead;
