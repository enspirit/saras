// Sorting: the decisions a member takes about an email. One operation moves an email to any step of its workflow (MoveEmail).
import { api } from '../api.ts';

/** Where a member moves an email: to a step of the workflow, named by its key. */
export const markEmail = (id: number, standing: string): Promise<unknown> => api('POST', `/emails/${id}/status`, { status: standing });
