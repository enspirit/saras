// SignIn — a visitor proves who they are and becomes a signed-in member.
import { verifyPassword } from '../../tooling/crypto.ts';
import { addressGiven } from '../given.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import { memberByAddress } from './state/members.ts';
import { admit } from './admit.ts';
import type { Admission } from './admit.ts';
import { withGuessingBrake } from './guessing-brake.ts';

export const signIn = operation({
  name: 'SignIn',
  call: (world, origin: string, given: { email?: unknown; password?: unknown }): Promise<Admission> =>
    withGuessingBrake(world, origin, async () => {
      const member = await memberByAddress(world.db, addressGiven(given.email));
      if (!member || !verifyPassword(String(given.password || ''), member.password_hash)) throw new Refusal('unauthenticated', 'auth.invalidCredentials');
      return admit(world, member.id);
    }),
});
