// BeginHostSignIn — a member starts connecting a mailbox by signing in at its host (Google,
// Microsoft): they are sent there, and their session remembers the sign-in, which
// ConnectMailboxByHostSignIn recognises the answer by. The same begins renewing the access to a
// mailbox already connected.
import { randomToken } from '../../tooling/crypto.ts';
import { authorizationUrl, isConfigured, isOAuthKind } from '../../tooling/mail/oauth.ts';
import { rememberHostSignIn } from '../access/state/sessions.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { connectsAsShared, rememberedSignIn } from './computations/mailboxes.ts';
import { mailboxToRenew } from './renew-mailbox-credentials.ts';

/** The address at the host where the member signs in. */
export const beginHostSignIn = operation({
  name: 'BeginHostSignIn',
  call: async ({ db, config }, actor: Actor, sessionId: string, kind: string, sharedAsked: boolean, renewsAsked: unknown = null): Promise<string> => {
    if (!isOAuthKind(kind) || !isConfigured(config, kind)) throw new Refusal('notFound', 'oauth.notConfigured');
    const renews = renewsAsked ? (await mailboxToRenew(db, actor, renewsAsked)).id : null;
    const state = randomToken(24);
    // Whether a shared mailbox was asked for is kept with the state, on our side of the round trip.
    await rememberHostSignIn(db, sessionId, rememberedSignIn({ kind, state, shared: connectsAsShared(actor, sharedAsked), renews }));
    return authorizationUrl(config, kind, state);
  },
});
