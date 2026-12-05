// StartOrganization — a person who has an account starts another organisation: they
// administer it, and stay a member of those they were.
//
//   DomPre   (none)
//   DomPost  an organisation exists, with this person as its administrator
//   ReqPre   sign-up is open: an organisation is made where the operator lets one be
//   ReqPost  named as asked, or after the domain of the person's address when no name is given
//            it starts with one prompt and one attribute of its own, as any organisation does
//            their session acts in it
import { maySignUp, organizationNameFor, signUpIsOpen } from '../computations/access.ts';
import { clipped } from '../computations/given.ts';
import { accepted } from '../refusal.ts';
import { addMembership, addOrganization } from '../state/members.ts';
import { actIn } from '../state/sessions.ts';
import type { Actor, World } from '../world.ts';
import { furnishOrganization } from './furnish-organization.ts';

export async function startOrganization({ db, config }: World, { member }: Actor, sessionId: string, name: unknown): Promise<void> {
  // Somebody asks, so the installation is not empty: the operator alone says whether sign-up is open.
  accepted(maySignUp(signUpIsOpen(config.allowSignup, false)));
  await db.transaction(async (tx) => {
    const organizationId = await addOrganization(tx, { name: organizationNameFor(clipped(name, 120), member.email), skipAutomated: config.skipAutomated });
    await addMembership(tx, member.id, organizationId, 'admin');
    await furnishOrganization(tx, organizationId, member.id, member.language);
    await actIn(tx, sessionId, member.id, organizationId);
  });
}
