// FetchMailbox — the software brings in what arrived in a mailbox's watched folder, sorted by
// the organisation's rules, then has proposals prepared where the organisation wants them.
//
//   DomPre   a mailbox that watches a folder
//   DomPost  the emails that arrived in that folder since the last fetch are kept, each where
//            the rules put it: to handle, unless one sets it aside (SortByRules)
//   ReqPre   (none: a mailbox that watches no folder is not fetched, and says so as its last error)
//   ReqPost  an email already kept is left as it is
//            no further back than the days chosen for the mailbox (those the server is set up for, when none were),
//            only what is unread when the mailbox says so, and no more at a time than the number the server is set up for,
//            the most recent first: how many that leaves for later fetches is told
//            what went wrong, fetching or preparing, is kept as the mailbox's last error
//            one fetch at a time per mailbox: whoever asks meanwhile shares the one under way,
//            or waits for its turn when it is under way on another server
//   ReqTrig  the mailbox watches a folder and has no last fetch: it was never fetched since it
//            watches what it does, or since saras was given access to it again (ChooseWatchedFolder,
//            RenewMailboxCredentials and ChangeMailboxServers leave it so). The software then fetches
//            it at once, where it fetches on its own: not where SYNC_INTERVAL_MINUTES is 0.
//   Then     PrepareProposals, unless fetching failed
//
// On the server's clock, for every mailbox that watches a folder, it is FetchEveryMailbox; asked
// by a member, FetchMailboxNow (fetch-mailbox-now.ts); asked by the software, with its token,
// FetchMailbox, both here. What they have in common is the fetching (`Sync`), which the world holds.
import type { FetchResult } from '../../../shared/mailbox.ts';
import { errorKind, errorMessage } from '../../tooling/errors.ts';
import { about, log } from '../../tooling/log.ts';
import { problem } from '../../tooling/messages.ts';
import type { ServerProblem } from '../../tooling/messages.ts';
import { daysFetched } from '../computations/mailboxes.ts';
import type { AccountRow } from '../model/mailbox.ts';
import { operation } from '../operation.ts';
import { asOwnerOf, prepareAs } from '../replying/prepare-proposals.ts';
import { ruled, sortByRules } from '../sorting/sort-by-rules.ts';
import { attributesOf } from '../state/attributes.ts';
import { keepFetched, knownIn } from '../state/emails.ts';
import { mailboxKept, recordFetch, watchedMailboxes } from '../state/mailboxes.ts';
import { organizationById } from '../state/members.ts';
import type { UntransactedReach } from '../world.ts';

/** What a fetch brought in, and what went wrong if anything did. */
export type SyncResult = FetchResult;

export interface Sync {
  syncAccount(account: AccountRow): Promise<SyncResult>;
  /**
   * What the software does of a mailbox that is to be fetched, when it is left so: it fetches it
   * at once, without being waited for, where it fetches on its own. What goes wrong is kept with
   * the mailbox, and logged. Where it does not (SYNC_INTERVAL_MINUTES is 0), the mailbox stays
   * to be fetched until the software, or a member, asks.
   */
  atOnce(account: AccountRow): void;
  syncAll(): Promise<void>;
}

/** What the fetching is made with. It takes its transactions itself: none is held while a mailbox or the LLM is asked. */
type Dependencies = UntransactedReach;

/** What a fetch brought in, and how many more emails it left in the folder for later ones. */
type Brought = Pick<FetchResult, 'fetched' | 'toCome'>;

/** Brings in what arrived in the folder and keeps it, sorted at once by the rules of the organisation's attributes (SortByRules). */
async function bringIn({ db, mail, config }: Dependencies, account: AccountRow, folder: string): Promise<Brought> {
  const known = await db.transaction((tx) => knownIn(tx, account.id, folder));
  const since = new Date(Date.now() - daysFetched(account.fetch_days, config) * 86_400_000);
  const { emails, toCome } = await mail.providerFor(account).listNew({ folder, since, unreadOnly: account.unread_only, limit: config.syncMaxEmails, known });
  // Kept all or none, by the rules as they are when they are kept.
  await db.transaction(async (tx) => {
    const rules = ruled(await attributesOf(tx, await organizationById(tx, account.org_id)));
    for (const email of emails) await keepFetched(tx, account.id, folder, email, sortByRules(rules, email, account.email));
  });
  return { fetched: emails.length, toCome };
}

/** The same, a failure being told and not thrown. */
async function broughtIn(deps: Dependencies, account: AccountRow, folder: string): Promise<Brought & { error: ServerProblem | null }> {
  try {
    return { ...(await bringIn(deps, account, folder)), error: null };
  } catch (e) {
    // By its kind only: the words of a mail host may name a folder. They are kept with the mailbox, for its members.
    log.warn('mailbox not fetched', { kind: account.kind, ...errorKind(e) });
    return { fetched: 0, toCome: 0, error: problem('sync.fetchFailed', { detail: errorMessage(e) }) };
  }
}

/** Proposals are prepared last, as the mailbox's owner, when the organisation writes them at fetch: the trigger of PrepareProposals. */
const prepared = async (deps: Dependencies, account: AccountRow): Promise<ServerProblem | null> => {
  const as = await deps.db.transaction((tx) => asOwnerOf(tx, account));
  return as.organization.automation === 'none' ? null : prepareAs(deps, account, as);
};

async function fetchOf(deps: Dependencies, account: AccountRow): Promise<SyncResult> {
  const { folder } = account;
  // Nothing is fetched until the user has said which folder to watch.
  if (!folder) return { fetched: 0, toCome: 0, error: problem('mailboxes.folderRequired') };
  const started = Date.now();
  const brought = await broughtIn(deps, account, folder);
  const error = brought.error ?? (await prepared(deps, account));
  await deps.db.transaction((tx) => recordFetch(tx, account.id, error));
  log.info('mailbox fetched', { kind: account.kind, fetched: brought.fetched, toCome: brought.toCome, problem: error?.code, ms: Date.now() - started });
  return { fetched: brought.fetched, toCome: brought.toCome, error };
}

/** The same, once no other server is fetching this mailbox: what that one brought in is then known, sorted and prepared, and is not again. */
async function inTurn(deps: Dependencies, account: AccountRow): Promise<SyncResult> {
  const release = await deps.db.hold(`fetch-mailbox:${account.id}`);
  try {
    return await fetchOf(deps, account);
  } finally {
    await release();
  }
}

/** Every line logged while a mailbox is fetched says which, by its number: a mailbox is never named in a log. */
const fetchInTurn = (deps: Dependencies, account: AccountRow): Promise<SyncResult> => about({ mailbox: account.id }, () => inTurn(deps, account));

const logged = (account: AccountRow) => (e: unknown) => log.error('fetch of a mailbox failed', { mailbox: account.id, error: errorMessage(e) });

export function createSync(deps: Dependencies): Sync {
  /** Mailbox -> fetch in flight on this server; whoever asks it meanwhile shares it instead of fetching twice. */
  const running = new Map<number, Promise<SyncResult>>();
  const syncAccount = (account: AccountRow): Promise<SyncResult> => {
    const inFlight = running.get(account.id) ?? fetchInTurn(deps, account).finally(() => running.delete(account.id));
    running.set(account.id, inFlight);
    return inFlight;
  };
  const syncAll = async (): Promise<void> => {
    for (const account of await deps.db.transaction(watchedMailboxes)) await syncAccount(account).catch(logged(account));
  };
  const atOnce = (account: AccountRow): void => {
    if (deps.config.syncIntervalMinutes > 0 && account.folder) void syncAccount(account).catch(logged(account));
  };
  return { syncAccount, syncAll, atOnce };
}

/** Asked by the software with its token: the mailbox of this number, of whatever organisation. */
export const fetchMailbox = operation({
  name: 'FetchMailbox',
  transactionPolicy: 'within_call',
  call: async ({ db, fetching }, mailboxId: unknown): Promise<SyncResult> => fetching.syncAccount(await db.transaction((tx) => mailboxKept(tx, mailboxId))),
});

/** On the server's clock, and asked by the software: every mailbox that watches a folder, one after the other. */
export const fetchEveryMailbox = operation({
  name: 'FetchEveryMailbox',
  transactionPolicy: 'within_call',
  call: ({ fetching }): Promise<void> => fetching.syncAll(),
});
