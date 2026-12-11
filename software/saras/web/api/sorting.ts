// Sorting: the decisions a member takes about an email. One operation moves an email to any step of its workflow (MoveEmail).
import { api } from '../api.ts';
import { operation } from '../operation.ts';

/** Where a member moves an email: to a step of the workflow, named by its key. */
export const markEmail = operation({ name: 'MoveEmail', call: (id: number, standing: string) => api('POST', `/emails/${id}/status`, { status: standing }) });
