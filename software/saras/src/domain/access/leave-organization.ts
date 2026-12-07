// LeaveOrganization — a person leaves the organisation their browser acts in, and stays a
// member of their others.
//
//   DomPre   a member of the organisation
//   DomPost  they are no longer one
//   ReqPre   the origin is not locked out
//            the member gives their current password
//            not the last administrator of the organisation
//            a member of another organisation: who leaves their only one leaves saras (DeleteOwnAccount)
//   ReqPost  a wrong password counts as a wrong guess
//            what belongs to the organisation outlives who created it: their prompts, their
//            shared mailboxes and the boards they shared pass to its longest-standing other administrator
//            what was theirs alone there goes: their personal mailboxes, with what was kept
//            from them, their own boards, their other sessions that act there
//            the session they leave from acts in the oldest of their other organisations
import { verifyPassword } from '../../tooling/crypto.ts';
import type { Sql } from '../../tooling/db.ts';
import { hasAnotherOrganization, mayLeave } from '../computations/access.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import { administratorsOf, endMembership, handOverWhatTheyMade, longestStandingAdministrator, membershipsOf } from '../state/members.ts';
import { actIn } from '../state/sessions.ts';
import type { Actor } from '../world.ts';
import { withGuessingBrake } from './guessing-brake.ts';

/** The session moves first: the membership then takes with it the sessions that still act there. */
async function leave(db: Sql, { member, organization }: Actor, sessionId: string, nextId: number): Promise<void> {
  const heir = await longestStandingAdministrator(db, organization.id, member.id);
  if (heir) await handOverWhatTheyMade(db, organization.id, member.id, heir);
  await actIn(db, sessionId, member.id, nextId);
  await endMembership(db, member.id, organization.id);
}

export const leaveOrganization = operation({
  name: 'LeaveOrganization',
  call: (world, origin: string, actor: Actor, sessionId: string, given: { password?: unknown }): Promise<void> =>
    withGuessingBrake(world, origin, async () => {
      const { member, membership, organization } = actor;
      if (!verifyPassword(String(given.password || ''), member.password_hash)) throw new Refusal('unauthenticated', 'auth.wrongPassword');
      accepted(mayLeave(membership.role, await administratorsOf(world.db, organization.id)));
      const others = (await membershipsOf(world.db, member.id)).filter((one) => one.org_id !== organization.id);
      accepted(hasAnotherOrganization(others.length));
      await leave(world.db, actor, sessionId, others[0]!.org_id);
    }),
});
