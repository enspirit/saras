// ChangePassword — a member replaces the password they sign in with.
import { hashPassword, verifyPassword } from '../../tooling/crypto.ts';
import { isLongEnough } from './computations/access.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import { setPassword } from './state/members.ts';
import { closeOtherSessions } from './state/sessions.ts';
import type { Actor } from '../world.ts';
import { withGuessingBrake } from './guessing-brake.ts';

export const changePassword = operation({
  name: 'ChangePassword',
  call: (world, origin: string, { member }: Actor, sessionId: string, given: { current?: unknown; next?: unknown }): Promise<void> =>
    withGuessingBrake(world, origin, async () => {
      if (!verifyPassword(String(given.current || ''), member.password_hash)) throw new Refusal('unauthenticated', 'auth.wrongPassword');
      const next = accepted(isLongEnough(given.next));
      await setPassword(world.db, member.id, hashPassword(next));
      await closeOtherSessions(world.db, member.id, sessionId);
    }),
});
