// CreateOrganization — a visitor signs up: their team gets its own space, and they administer it.
//
//   DomPre   nobody has this address
//   DomPost  an organisation exists, with this person as its administrator, signed in
//   ReqPre   the origin is not locked out
//            sign-up is open: the operator allows it, or nobody has an account yet
//            the address is one
//            the password has ten characters or more
//   ReqPost  named after the domain of the address when no name is given
//            it starts with one prompt and one attribute of its own, a priority, in the person's language,
//            and sets automated mail aside or not as the installation says
//            a refused sign-up leaves no organisation behind
import { addressGiven, clipped, languageGiven } from '../computations/given.ts';
import { isAnAddress, maySignUp, organizationNameFor, signUpIsOpen } from '../computations/access.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { addOrganization, installationIsEmpty } from '../state/members.ts';
import { admit } from './admit.ts';
import type { Admission } from './admit.ts';
import { furnishOrganization } from './furnish-organization.ts';
import { withGuessingBrake } from './guessing-brake.ts';
import { openAccount } from './open-account.ts';

export interface SignUp {
  organization?: unknown;
  email?: unknown;
  password?: unknown;
  name?: unknown;
  language?: unknown;
}

export const createOrganization = operation({
  name: 'CreateOrganization',
  call: (world, origin: string, given: SignUp): Promise<Admission> =>
    withGuessingBrake(world, origin, async () => {
      const { db, config } = world;
      accepted(maySignUp(signUpIsOpen(config.allowSignup, await installationIsEmpty(db))));
      const address = addressGiven(given.email);
      const language = languageGiven(given.language);
      accepted(isAnAddress(address));
      const organizationId = await addOrganization(db, { name: organizationNameFor(clipped(given.organization, 120), address), skipAutomated: config.skipAutomated });
      const memberId = await openAccount(db, { organizationId, address, password: given.password, role: 'admin', language, name: clipped(given.name, 120) });
      await furnishOrganization(db, organizationId, memberId, language);
      return admit(world, memberId);
    }),
});
