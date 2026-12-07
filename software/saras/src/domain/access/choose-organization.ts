// ChooseOrganization — a person who is a member of several organisations chooses the one
// their browser acts in.
//
//   DomPre   (none: choosing the one acted in changes nothing)
//   DomPost  the session acts in the organisation chosen
//   ReqPre   the person is a member of the organisation chosen
//   ReqPost  a sign-in under way at a mail host is forgotten
//            where they next sign in, it is there
import { isOneOfTheirs } from '../computations/access.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { membershipsOf } from '../state/members.ts';
import { actIn } from '../state/sessions.ts';
import type { Actor } from '../world.ts';

export const chooseOrganization = operation({
  name: 'ChooseOrganization',
  call: async ({ db }, { member }: Actor, sessionId: string, organizationId: unknown): Promise<void> => {
    const theirs = await membershipsOf(db, member.id);
    const chosen = accepted(isOneOfTheirs(theirs.find((one) => one.org_id === Number(organizationId))));
    await actIn(db, sessionId, member.id, chosen.org_id);
  },
});
