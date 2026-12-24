// Sorting: the decisions a member takes about an email. One operation moves an email to any step of its workflow (MoveEmail).
import type { ThreadsMerged } from '../../shared/merged.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';

/** Where a member moves an email: to a step of the workflow, named by its key. */
export const markEmail = operation({ name: 'MoveEmail', call: (id: number, standing: string) => api('POST', `/emails/${id}/status`, { status: standing }) });

/** The title a member gives the thread of an email, in the place of its subject: a blank one takes it away. */
export const nameThread = operation({ name: 'NameThread', call: (emailId: number, title: string) => api('PUT', `/emails/${emailId}/title`, { title }) });

/** The conversation of an email takes those of others, each named by an email of it: one card holds them all (decision 0157). */
export const mergeThreads = operation({ name: 'MergeThreads', call: (emailId: number, ids: number[]) => api<ThreadsMerged>('POST', `/emails/${emailId}/merge`, { ids }) });

/** Every conversation merged into the one of an email has its own card again. */
export const separateThread = operation({ name: 'SeparateThread', call: (emailId: number) => api('POST', `/emails/${emailId}/separate`) });
