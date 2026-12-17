// NameThread — a member gives the thread of an email a title of their own, or takes it away.
import { operation } from '../operation.ts';
import { emailFor, nameThreadOf } from '../emails/state/emails.ts';
import { titleGiven } from './computations/sorting.ts';
import type { Actor } from '../world.ts';

export const nameThread = operation({
  name: 'NameThread',
  call: async ({ db }, actor: Actor, emailId: unknown, title: unknown): Promise<void> => {
    const email = await emailFor(db, actor, emailId);
    await nameThreadOf(db, email.id, titleGiven(title));
  },
});
