// DeleteMember — an administrator removes a member from the organisation: their membership
// of it ends.
//
//   DomPre   a member of the organisation
//   DomPost  they are no longer one; a person who was a member of nothing else is gone
//   ReqPre   the member who asks is an administrator
//            not oneself (that is DeleteOwnAccount)
//   ReqPost  what belongs to the organisation outlives who created it: their prompts, their
//            shared mailboxes and the boards they shared pass to the administrator who deletes them
//            what was theirs alone in the organisation goes: their personal mailboxes, with what
//            was kept from them, their own boards, the sessions that act there
//            a person who is a member of another organisation stays who they are there: their
//            password, their second factor, and what is theirs in it
import { isAdministrator, mayDeleteMember } from '../computations/access.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { endMembership, handOverWhatTheyMade, memberOf } from '../state/members.ts';
import type { Actor } from '../world.ts';

export const deleteMember = operation({
  name: 'DeleteMember',
  call: async ({ db }, actor: Actor, memberId: unknown): Promise<void> => {
    accepted(isAdministrator(actor));
    const target = await memberOf(db, actor.organization.id, memberId);
    accepted(mayDeleteMember(target.id, actor.member.id));
    await handOverWhatTheyMade(db, actor.organization.id, target.id, actor.member.id);
    await endMembership(db, target.id, actor.organization.id);
  },
});
