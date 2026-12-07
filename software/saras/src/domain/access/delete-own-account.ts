// DeleteOwnAccount — a person leaves saras: their account is deleted, by themselves, with
// their membership of every organisation.
//
//   DomPre   a member
//   DomPost  the person is gone, with their memberships and their sessions
//   ReqPre   the origin is not locked out
//            the member gives their current password
//            not the last administrator of any of their organisations: they first appoint
//            another there, or delete that organisation (DeleteOrganization)
//   ReqPost  a wrong password counts as a wrong guess
//            what belongs to an organisation outlives who created it: in each of theirs, their
//            prompts, their shared mailboxes and the boards they shared pass to its
//            longest-standing other administrator
//            their personal mailboxes go with them, with what was stored from them (the database's doing)
import { verifyPassword } from '../../tooling/crypto.ts';
import type { Sql } from '../../tooling/db.ts';
import { mayLeaveEach } from './computations/access.ts';
import type { MembershipRow } from '../model/member.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import { administratorsOf, forgetMember, handOverWhatTheyMade, longestStandingAdministrator, membershipsOf } from './state/members.ts';
import type { Actor } from '../world.ts';
import { withGuessingBrake } from './guessing-brake.ts';

/** In each of their organisations, what a person made for it passes on; then the person goes. */
async function leave(db: Sql, memberId: number, memberships: MembershipRow[]): Promise<void> {
  for (const { org_id } of memberships) {
    const heir = await longestStandingAdministrator(db, org_id, memberId);
    if (heir) await handOverWhatTheyMade(db, org_id, memberId, heir);
  }
  await forgetMember(db, memberId);
}

/**
 * What a person is in each of their organisations, with how many administrators it has: one after the other, on the one
 * transaction, and in the order of the organisations' numbers, since counting holds each: two who leave at once wait for
 * each other, never on each other.
 */
async function standingIn(db: Sql, memberships: MembershipRow[]): Promise<{ role: MembershipRow['role']; administrators: number }[]> {
  const theirs = [];
  for (const { role, org_id } of [...memberships].sort((a, b) => a.org_id - b.org_id)) theirs.push({ role, administrators: await administratorsOf(db, org_id) });
  return theirs;
}

export const deleteOwnAccount = operation({
  name: 'DeleteOwnAccount',
  call: (world, origin: string, { member }: Actor, given: { password?: unknown }): Promise<void> =>
    withGuessingBrake(world, origin, async () => {
      if (!verifyPassword(String(given.password || ''), member.password_hash)) throw new Refusal('unauthenticated', 'auth.wrongPassword');
      const memberships = await membershipsOf(world.db, member.id);
      accepted(mayLeaveEach(await standingIn(world.db, memberships)));
      await leave(world.db, member.id, memberships);
    }),
});
