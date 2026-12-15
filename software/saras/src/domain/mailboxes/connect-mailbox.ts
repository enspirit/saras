// ConnectMailbox — a member connects a mailbox to their organisation, with credentials that
// were just seen to work. The two ways of getting such credentials are the two operations
// that end here: ConnectMailboxByServers and ConnectMailboxByHostSignIn.
//
// A mailbox the member may use already is renewed, not connected again. One somebody else holds
// is contested, and passes or stays where it is as decision 0032 says: at once or not at all,
// whichever server is asked, and only while it holds the credentials that were tried.
import { errorKind } from '../../tooling/errors.ts';
import { log } from '../../tooling/log.ts';
import { isTheMailboxHeld, mayContest, passes, trialOf, uses } from './computations/contest.ts';
import type { Trial } from './computations/contest.ts';
import { Refusal, accepted } from '../refusal.ts';
import { addMailbox, forgetMailboxHolding, mailboxAt } from './state/mailboxes.ts';
import type { NewMailbox } from './state/mailboxes.ts';
import { organizationById } from '../access/state/members.ts';
import type { AccountKind, AccountRow, ImapCredentials, OAuthTokens, ServerCredentials } from '../model/mailbox.ts';
import type { Actor, Units, Untransacted } from '../world.ts';

export interface MailboxToConnect {
  kind: AccountKind;
  address: string;
  displayName: string;
  shared: boolean;
  /** Whether the access given lets saras change the mailbox: a password does; a host says (decision 0091). */
  mayChange: boolean;
}

type Credentials = ImapCredentials | OAuthTokens;

/** The incoming server of a mailbox reached by its servers; none for one a host gives access to. */
const incoming = (kind: AccountKind, credentials: Credentials): ServerCredentials | null => (kind === 'imap' ? (credentials as ImapCredentials).imap : null);

/** The credentials held are put to the test those of who connects just passed. What it showed is logged by its kind: no word of a mail server. */
async function tried({ mail }: Pick<Untransacted, 'mail'>, held: AccountRow): Promise<Trial> {
  const failure = await (async () => mail.providerFor(held).verify())().then(() => null, errorKind);
  const trial = trialOf(failure);
  log.info('mailbox.contested', { mailbox: held.id, kind: held.kind, trial, ...failure });
  return trial;
}

/** DomPre, of an address somebody holds: refused unless the mailbox passes to the member's organisation. */
async function contested(world: Untransacted, actor: Actor, held: AccountRow, kind: AccountKind, credentials: Credentials): Promise<void> {
  const heldBy = incoming(held.kind, world.vault.open<Credentials>(held.config_enc));
  accepted(mayContest(uses(actor, held), isTheMailboxHeld(kind, incoming(kind, credentials), heldBy)));
  const holder = await world.db.transaction((tx) => organizationById(tx, held.org_id));
  accepted(passes(await tried(world, held), holder.created_at, actor.organization.created_at));
}

/** The mailbox passes: disconnected where it was and connected anew, in one transaction, while it holds the credentials that were tried. */
const passed = (db: Units, held: AccountRow, mailbox: NewMailbox): Promise<AccountRow> =>
  db.transaction(async (tx) => {
    if (!(await forgetMailboxHolding(tx, held))) throw new Refusal('conflict', 'mailboxes.alreadyConnected');
    return addMailbox(tx, mailbox);
  });

/** The mailbox is connected when nobody holds its address; who holds it is told otherwise, and nothing is connected yet. */
const connectedUnlessHeld = (db: Units, mailbox: NewMailbox): Promise<{ connected: AccountRow } | { held: AccountRow }> =>
  db.transaction(async (tx) => {
    const held = await mailboxAt(tx, mailbox.address);
    return held ? { held } : { connected: await addMailbox(tx, mailbox) };
  });

/** What ConnectMailboxByServers and ConnectMailboxByHostSignIn end with. No transaction is held while the credentials held are tried. */
export async function connectMailbox(world: Untransacted, actor: Actor, { kind, address, displayName, shared, mayChange }: MailboxToConnect, credentials: Credentials): Promise<AccountRow> {
  const mailbox: NewMailbox = { organizationId: actor.organization.id, ownerId: actor.member.id, shared, kind, address, displayName, sealedCredentials: world.vault.seal(credentials), mayChange };
  const first = await connectedUnlessHeld(world.db, mailbox);
  if ('connected' in first) return first.connected;
  const { held } = first;
  await contested(world, actor, held, kind, credentials);
  const connected = await passed(world.db, held, mailbox);
  log.info('mailbox.passed', { mailbox: connected.id, from: held.id, organization: actor.organization.id, holder: held.org_id });
  return connected;
}
