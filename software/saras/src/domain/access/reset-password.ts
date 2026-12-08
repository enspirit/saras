// ResetPassword — someone holding a link to choose a new password chooses it.
// CheckPasswordReset tells first whose password the link is for.
import { hashPassword } from '../../tooling/crypto.ts';
import { isLongEnough } from './computations/access.ts';
import type { UserRow } from '../model/member.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import { setPassword } from './state/members.ts';
import { forgetPasswordResetsOf, memberResetting } from './state/password-resets.ts';
import { closeSessionsOf } from './state/sessions.ts';
import type { Transacted } from '../world.ts';
import { withGuessingBrake } from './guessing-brake.ts';

/** The member a link to a new password is for: what CheckPasswordReset tells of, and ResetPassword changes the password of. */
export async function memberOfLink({ db }: Pick<Transacted, 'db'>, token: unknown): Promise<UserRow> {
  const member = await memberResetting(db, token);
  if (!member) throw new Refusal('notFound', 'auth.resetInvalid');
  return member;
}

export const resetPassword = operation({
  name: 'ResetPassword',
  call: (world, origin: string, given: { token?: unknown; password?: unknown }): Promise<void> =>
    withGuessingBrake(world, origin, async () => {
      const member = await memberOfLink(world, given.token);
      const password = accepted(isLongEnough(given.password));
      await setPassword(world.db, member.id, hashPassword(password));
      await forgetPasswordResetsOf(world.db, member.id);
      await closeSessionsOf(world.db, member.id);
    }),
});
