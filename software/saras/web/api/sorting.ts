// Sorting: the decisions a member takes about an email. One operation moves an email to any step of its workflow (MoveEmail).
import { api } from '../api.ts';
import { operation } from '../operation.ts';

/** Where a member moves an email: to a step of the workflow, named by its key. */
export const markEmail = operation({ name: 'MoveEmail', call: (id: number, standing: string) => api('POST', `/emails/${id}/status`, { status: standing }) });

/** The title a member gives the thread of an email, in the place of its subject: a blank one takes it away. */
export const nameThread = operation({ name: 'NameThread', call: (emailId: number, title: string) => api('PUT', `/emails/${emailId}/title`, { title }) });
