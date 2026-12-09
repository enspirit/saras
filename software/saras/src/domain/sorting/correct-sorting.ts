// A member says where a thread stands, and nothing else does: the thread of the email moves to the step asked.
//
//   fetch    the email
//   decide   may it move to the step asked           (pure: mayMoveTo)
//   execute  its thread stands where the member says
import type { EmailStatus } from '../model/email.ts';
import { mayMoveTo } from './computations/sorting.ts';
import { accepted } from '../refusal.ts';
import { emailFor, sortByMember } from '../emails/state/emails.ts';
import type { Actor, Transacted } from '../world.ts';

export async function correctSorting({ db }: Transacted, actor: Actor, emailId: unknown, status: EmailStatus): Promise<void> {
  const email = await emailFor(db, actor, emailId);
  accepted(mayMoveTo(status));
  await sortByMember(db, email.id, status);
}
