// CreatePasswordResetLink — an administrator gets, for a member who lost their password, a
// link to choose a new one, to hand to them.
//
//   DomPre   a member of the organisation
//   DomPost  a link to choose a new password exists for them, replacing any earlier one
//   ReqPre   the member who asks is an administrator
//            the member is one of no other organisation: a password is the person's, wherever they use it
//   ReqPost  the link is told once, good once, for an hour; only its hash is kept
import type { PasswordResetLink } from '../../../shared/access.ts';
import { randomToken } from '../../tooling/crypto.ts';
import { isAdministrator, mayResetAccessOf } from '../computations/access.ts';
import { resetLink } from '../computations/password-reset.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { memberOf, membershipsOf } from '../state/members.ts';
import { keepPasswordReset, RESET_MINUTES } from '../state/password-resets.ts';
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
