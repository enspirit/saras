// Threads as the server keeps them: a box's threads, each shown by its newest email, and the
// emails exchanged in one of them.
import type { WhoseTurn } from '../../shared/board.ts';
import type { Box, EmailSummary, ThreadsOfBox } from '../../shared/email.ts';
import { readAhead } from '../ahead.ts';
import { api } from '../api.ts';

/** A box, or every box, as searched, and of those whose turn it is when that is said: its threads, most recent first; since a moment, with what changed. */
export function readThreads(box: Box | 'all', search = '', { lastWord, drafting }: WhoseTurn = {}, since?: Date): Promise<ThreadsOfBox> {
  const turn = { ...(lastWord ? { lastWord } : {}), ...(drafting === undefined ? {} : { drafting: String(drafting) }) };
  const asked = new URLSearchParams({ box, ...(search ? { search } : {}), ...turn, ...(since ? { changedSince: since.toISOString() } : {}) });
  return api<ThreadsOfBox>('GET', `/threads?${asked}`);
}

const thread = readAhead((id: number) => api<EmailSummary[]>('GET', `/threads/${id}`));

/** The emails exchanged in one thread, the oldest first. */
export const readThread: (id: number) => Promise<EmailSummary[]> = thread.read;

/** The same, asked ahead of the page that will show the thread (../ahead.ts). */
export const threadAhead: (id: number) => Promise<EmailSummary[]> = thread.ahead;
