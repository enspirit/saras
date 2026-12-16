// ConnectMailboxByHostSignIn — a member connects a mailbox by signing in at its host (Google,
// Microsoft), which then tells us whose mailbox it is. It takes two steps, the member being
// away at the host in between: BeginHostSignIn (begin-host-sign-in.ts), then this one.
//
// The same two steps renew the access to a mailbox already connected (RenewMailboxCredentials),
// when the sign-in was begun for that.
import { PartialGrant, exchangeCode, fetchIdentity, isConfigured, isOAuthKind } from '../../tooling/mail/oauth.ts';
import type { Granted } from '../../tooling/mail/oauth.ts';
import { answersSignIn, connectsAsShared, isSameMailbox, signInRemembered } from './computations/mailboxes.ts';
import type { HostSignIn } from './computations/mailboxes.ts';
import { clipped } from '../given.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import { forgetHostSignIn } from '../access/state/sessions.ts';
import type { AccountRow, OAuthKind } from '../model/mailbox.ts';
import type { Config } from '../../tooling/config.ts';
import type { Actor, Untransacted } from '../world.ts';
import { connectMailbox } from './connect-mailbox.ts';
import { mailboxToRenew, renewWith } from './renew-mailbox-credentials.ts';

type Fetch = typeof fetch;

export interface HostAnswer {
  kind: string;
  /** What the session remembered when the answer came. */
  remembered: string | null | undefined;
  state: unknown;
  code: unknown;
  error: unknown;
}

/** What the host grants and whose mailbox it says it is. ReqPre: lasting access. */
async function grantedBy({ config }: { config: Config }, kind: OAuthKind, code: unknown, fetchImpl: Fetch): Promise<Granted & { identity: { email: string; name: string } }> {
  try {
    const { tokens, changes } = await exchangeCode(config, kind, String(code || ''), fetchImpl);
    if (!tokens.refreshToken) throw new Error('no refresh token received');
    return { tokens, changes, identity: await fetchIdentity(kind, tokens.accessToken, fetchImpl) };
  } catch (e) {
    if (e instanceof PartialGrant) throw new Refusal('forbidden', 'oauth.partialGrant');
    throw new Refusal('upstream', 'oauth.failed', { detail: e instanceof Error ? e.message : String(e) });
  }
}

/** ReqPre of the answer itself: for a host this server is set up for, not a refusal, and to the sign-in the session remembers. */
function signInAnswered({ config }: { config: Config }, answer: HostAnswer): { kind: OAuthKind; remembered: HostSignIn } {
  const { kind } = answer;
  if (!isOAuthKind(kind) || !isConfigured(config, kind)) throw new Refusal('notFound', 'oauth.notConfigured');
  if (answer.error) throw new Refusal('forbidden', 'oauth.denied', { detail: clipped(answer.error, 100) });
  const remembered = signInRemembered(answer.remembered);
  accepted(answersSignIn(remembered, kind, answer.state));
  return { kind, remembered };
}

async function renewByHostSignIn(world: Untransacted, actor: Actor, mailboxId: number, kind: OAuthKind, address: string, { tokens, changes }: Granted): Promise<AccountRow> {
  const mailbox = await world.db.transaction((tx) => mailboxToRenew(tx, actor, mailboxId));
  accepted(isSameMailbox(mailbox, kind, address));
  return renewWith(world, mailbox, tokens, changes);
}

export const connectMailboxByHostSignIn = operation({
  name: 'ConnectMailboxByHostSignIn',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, sessionId: string, answer: HostAnswer, fetchImpl: Fetch): Promise<AccountRow> => {
    // Forgotten first, and for good: an answer that is refused cannot be given again.
    await world.db.transaction((tx) => forgetHostSignIn(tx, sessionId));
    const { kind, remembered } = signInAnswered(world, answer);
    const { tokens, changes, identity } = await grantedBy(world, kind, answer.code, fetchImpl);
    if (remembered.renews) return renewByHostSignIn(world, actor, remembered.renews, kind, identity.email, { tokens, changes });
    return connectMailbox(world, actor, { kind, address: identity.email, displayName: identity.name, shared: connectsAsShared(actor, remembered.shared), mayChange: changes }, tokens);
  },
});
