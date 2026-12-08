// FetchMailbox — the software brings in what arrived in a mailbox's watched folder, each email in
// its thread, and what the mailbox sent in those threads; then has proposals prepared where the
// organisation wants them. An email that joins a thread leaves it standing where it stood; one
// that starts a thread starts it to sort.
//
// On the server's clock, for every mailbox that watches a folder, it is FetchEveryMailbox
// (fetch-every-mailbox.ts); asked by a member, FetchMailboxNow (fetch-mailbox-now.ts); asked by the
// software, with its token, FetchMailbox, here. What they have in common is the fetching (`Sync`),
// made here, which the world holds.
import type { FetchResult } from '../../../shared/mailbox.ts';
import { errorKind, errorMessage } from '../../tooling/errors.ts';
import { about, log } from '../../tooling/log.ts';
import { problem } from '../../tooling/messages.ts';
import type { ServerProblem } from '../../tooling/messages.ts';
import { daysFetched } from './computations/mailboxes.ts';
import type { ThreadHeaders } from '../model/email.ts';
import type { AccountRow } from '../model/mailbox.ts';
import { operation } from '../operation.ts';
import { asOwnerOf, prepareAs } from '../replying/prepare-proposals.ts';
import { sentIsWanted } from '../emails/computations/threads.ts';
import { keepFetched, knownIn, sentKnownIn, threadsKeptIn } from '../emails/state/emails.ts';
import { mailboxKept, recordFetch, watchedMailboxes } from './state/mailboxes.ts';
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

/** How far back a mailbox is fetched, from now. */
const fetchedSince = (account: AccountRow, config: Dependencies['config']): Date => new Date(Date.now() - daysFetched(account.fetch_days, config) * 86_400_000);

/** Brings in what the mailbox sent in the threads that are kept, by saras or by a mail client: each joins its thread (decision 0042). */
async function bringInSent({ db, mail, config }: Dependencies, account: AccountRow, watched: string): Promise<void> {
  const { known, kept } = await db.transaction(async (tx) => ({ known: await sentKnownIn(tx, account.id), kept: await threadsKeptIn(tx, account.id) }));
  const query = { watched, since: fetchedSince(account, config), limit: config.syncMaxEmails, known, wanted: (headers: ThreadHeaders) => sentIsWanted(kept, headers) };
  const { folder, emails } = await mail.providerFor(account).listSent(query);
  await db.transaction(async (tx) => {
    for (const email of emails) await keepFetched(tx, account.id, folder, email, true);
  });
}

/** Brings in what arrived in the folder and keeps it, all or none. */
async function bringIn({ db, mail, config }: Dependencies, account: AccountRow, folder: string): Promise<Brought> {
  const known = await db.transaction((tx) => knownIn(tx, account.id, folder));
  const { emails, toCome } = await mail.providerFor(account).listNew({ folder, since: fetchedSince(account, config), unreadOnly: account.unread_only, limit: config.syncMaxEmails, known });
  await db.transaction(async (tx) => {
    for (const email of emails) await keepFetched(tx, account.id, folder, email);
  });
  return { fetched: emails.length, toCome };
}

/** What a fetch did: what it brought in, whether the folder watched was read, and what went wrong if anything did. */
type Fetched = Brought & { arrived: boolean; error: ServerProblem | null };

/**
 * What arrived, then what the mailbox sent, a failure being told and not thrown. What arrived is kept and counted
 * whatever becomes of what was sent: a folder of sent messages that cannot be read hides nothing of the other.
 */
async function broughtIn(deps: Dependencies, account: AccountRow, folder: string): Promise<Fetched> {
  const fetched: Fetched = { fetched: 0, toCome: 0, arrived: false, error: null };
  try {
    Object.assign(fetched, await bringIn(deps, account, folder), { arrived: true });
    await bringInSent(deps, account, folder);
  } catch (e) {
    // By its kind only: the words of a mail host may name a folder. They are kept with the mailbox, for its members.
    log.warn('mailbox not fetched', { kind: account.kind, arrived: fetched.arrived, ...errorKind(e) });
    fetched.error = problem('sync.fetchFailed', { detail: errorMessage(e) });
  }
  return fetched;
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
  // Proposals are written for what arrived, whatever became of what was sent; the problem of the fetch is the one told.
  const unprepared = brought.arrived ? await prepared(deps, account) : null;
  const error = brought.error ?? unprepared;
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
