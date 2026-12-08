// What MarkNoReplyNeeded, IgnoreEmail and MoveBackToHandle have in common: a member has the
// last word on where an email stands.
//
//   fetch    the email
//   decide   may it move to the step asked           (pure: mayMoveTo)
//   execute  it stands where the member says, and the verdict is theirs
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
