// Pure decisions about a mailbox that somebody holds and somebody else connects: who gets it.
// An address is connected once on the installation (decision 0030); the contest is decision 0032.
import type { AccountKind, AccountRow, ServerCredentials } from '../../model/mailbox.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import type { Actor } from '../../world.ts';

const stays = (): Verdict<never> => refuse('conflict', 'mailboxes.alreadyConnected');

/** Derived notion "may use a mailbox", of one that is at hand: it is in the organisation acted in, and theirs or shared. */
export const uses = ({ member, organization }: Actor, mailbox: Pick<AccountRow, 'org_id' | 'user_id' | 'shared'>): boolean =>
  mailbox.org_id === organization.id && (mailbox.shared || mailbox.user_id === member.id);

/**
 * Whether who connects was let in to the very mailbox that is held. A host signed in at says
 * whose mailbox it is. Servers say nothing of the address, which is what the member typed: the
 * mailbox is the one held when its incoming server and its user are, since the password just
 * taken there is then that mailbox's. `given` and `heldBy` are the incoming servers, of
 * mailboxes reached by their servers.
 */
export const isTheMailboxHeld = (kind: AccountKind, given: ServerCredentials | null, heldBy: ServerCredentials | null): boolean =>
  kind !== 'imap' || (given !== null && heldBy !== null && given.host.toLowerCase() === heldBy.host.toLowerCase() && given.user === heldBy.user);

/** DomPre of ConnectMailbox, of an address somebody holds: a mailbox the member may use is renewed, not connected again; and only the very mailbox held is contested. */
export const mayContest = (usesIt: boolean, theMailboxHeld: boolean): Verdict<true> => (!usesIt && theMailboxHeld ? accept(true) : stays());

/** What trying the credentials held showed: they work, the mailbox's servers or its host refuse them, or nobody could tell. */
export type Trial = 'work' | 'refused' | 'untried';

/** What an IMAP server says of a login it refuses for what the credentials are (RFC 5530); the others it refuses for now, or for how it was asked. */
const OF_THE_CREDENTIALS = new Set(['AUTHENTICATIONFAILED', 'AUTHORIZATIONFAILED', 'EXPIRED']);

/** A login the incoming server answered no to, with no reason or with one that is the credentials'. */
const refusedAtLogin = ({ authenticationFailed, responseStatus, serverResponseCode }: Record<string, unknown>): boolean =>
  authenticationFailed === true && responseStatus === 'NO' && (serverResponseCode === undefined || OF_THE_CREDENTIALS.has(String(serverResponseCode)));

/**
 * What a failure to get in says of the credentials, by its kind: the codes of `errorKind`, none
 * when we got in. Refused when who was asked said so of them, for good: the incoming server at
 * login, the outgoing one with a permanent answer (5xx), a host that takes back its lasting
 * access (`invalid_grant`) or no longer takes what it gave (401). Anything else leaves them
 * untried: no answer, a server down, a refusal for now, TLS.
 */
export function trialOf(failure: Record<string, unknown> | null): Trial {
  if (!failure) return 'work';
  if (refusedAtLogin(failure)) return 'refused';
  if (failure.code === 'EAUTH' && Number(failure.responseCode) >= 500) return 'refused';
  return failure.code === 'invalid_grant' || failure.status === 401 ? 'refused' : 'untried';
}

/**
 * DomPre of ConnectMailbox, of the very mailbox somebody else holds: it passes when the
 * credentials held are refused, or work while the newcomer's organisation is the older. Two of
 * an age keep things as they are, and so does one organisation: a colleague's own mailbox.
 */
export const passes = (trial: Trial, holderSince: Date, newcomerSince: Date): Verdict<true> =>
  trial === 'refused' || (trial === 'work' && newcomerSince.getTime() < holderSince.getTime()) ? accept(true) : stays();
