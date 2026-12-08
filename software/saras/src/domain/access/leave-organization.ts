// LeaveOrganization — a person leaves the organisation their browser acts in, and stays a
// member of their others.
import { verifyPassword } from '../../tooling/crypto.ts';
import type { Sql } from '../../tooling/db.ts';
import { hasAnotherOrganization, mayLeave } from './computations/access.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import { administratorsOf, endMembership, handOverWhatTheyMade, longestStandingAdministrator, membershipsOf } from './state/members.ts';
import { actIn } from './state/sessions.ts';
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
