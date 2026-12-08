// CreateOrganization — a visitor signs up: their team gets its own space, and they administer it.
import { addressGiven, clipped, languageGiven } from '../given.ts';
import { isAnAddress, maySignUp, organizationNameFor, signUpIsOpen } from './computations/access.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { addOrganization, installationIsEmpty } from './state/members.ts';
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
