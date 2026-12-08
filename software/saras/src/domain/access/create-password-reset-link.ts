// CreatePasswordResetLink — an administrator gets, for a member who lost their password, a
// link to choose a new one, to hand to them.
import type { PasswordResetLink } from '../../../shared/access.ts';
import { randomToken } from '../../tooling/crypto.ts';
import { isAdministrator, mayResetAccessOf } from './computations/access.ts';
import { resetLink } from './computations/password-reset.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { memberOf, membershipsOf } from './state/members.ts';
import { keepPasswordReset, RESET_MINUTES } from './state/password-resets.ts';
import type { Actor } from '../world.ts';

export const createPasswordResetLink = operation({
  name: 'CreatePasswordResetLink',
  call: async ({ db, config }, actor: Actor, memberId: unknown): Promise<PasswordResetLink> => {
    accepted(isAdministrator(actor));
    const member = await memberOf(db, actor.organization.id, memberId);
    accepted(mayResetAccessOf((await membershipsOf(db, member.id)).length));
    const token = randomToken();
    await keepPasswordReset(db, member.id, token);
    return { link: resetLink(config.baseUrl, token), validMinutes: RESET_MINUTES };
  },
});
