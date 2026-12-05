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
import type { Db } from '../../tooling/db.ts';
import { mayLeaveEach } from '../computations/access.ts';
import type { MembershipRow } from '../model/member.ts';
import { Refusal, accepted } from '../refusal.ts';
import { administratorsOf, forgetMember, handOverWhatTheyMade, longestStandingAdministrator, membershipsOf } from '../state/members.ts';
import type { Actor, World } from '../world.ts';
import { withGuessingBrake } from './guessing-brake.ts';

/** In each of their organisations, what a person made for it passes on; then the person goes. */
async function leave(tx: Db, memberId: number, memberships: MembershipRow[]): Promise<void> {
  for (const { org_id } of memberships) {
    const heir = await longestStandingAdministrator(tx, org_id, memberId);
    if (heir) await handOverWhatTheyMade(tx, org_id, memberId, heir);
  }
  await forgetMember(tx, memberId);
}

export function deleteOwnAccount(world: World, origin: string, { member }: Actor, given: { password?: unknown }): Promise<void> {
  const { db } = world;
  return withGuessingBrake(world, origin, async () => {
    if (!verifyPassword(String(given.password || ''), member.password_hash)) throw new Refusal('unauthenticated', 'auth.wrongPassword');
    const memberships = await membershipsOf(db, member.id);
    const theirs = await Promise.all(memberships.map(async ({ role, org_id }) => ({ role, administrators: await administratorsOf(db, org_id) })));
    accepted(mayLeaveEach(theirs));
    await db.transaction((tx) => leave(tx, member.id, memberships));
  });
}
