// ReadThread — observation: the emails of one thread a member may see, oldest first: what was
// exchanged in it. A thread the member may not see is not found.
import type { EmailSummary } from '../../../shared/email.ts';
import { emailSummaries } from './state/email-summaries.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import type { Actor } from '../world.ts';

export const readThread = operation({
  name: 'ReadThread',
  call: async ({ db }, actor: Actor, id: unknown): Promise<EmailSummary[]> => {
    const emails = await emailSummaries(db, actor, { sql: ['e.thread_ref = $3'], params: [Number(id) || 0] }, '', true);
    if (!emails.length) throw new Refusal('notFound', 'emails.notFound');
    return emails;
  },
});
