// FetchMailbox — the software brings in what arrived in a mailbox's watched folder, each email in
// its thread, and what the mailbox sent in those threads; then has proposals prepared where the
// organisation wants them. An email that joins a thread leaves it standing where it stood; one
// that starts a thread starts it to sort.
//
// On the server's clock, for every mailbox that watches a folder, it is FetchEveryMailbox; asked by
// a member, FetchMailboxNow, and from the top of its folders FetchMailboxFromTheTop; asked by the
// software, with its token, FetchMailbox, here; and of the mailboxes of which something is left to
// come, FetchWhatIsLeft: each in the file of its name. What they have in common is the fetching
// (`Sync`), made here, which the world holds. How a folder is read is in read-folder.ts (decision 0061).
import type { FetchResult } from '../../../shared/mailbox.ts';
import { errorKind, errorMessage } from '../../tooling/errors.ts';
import { log } from '../../tooling/log.ts';
import { span } from '../../tooling/events.ts';
import { HostSaysWait } from '../../tooling/mail/wait.ts';
import { decodeProblem, problem } from '../../tooling/messages.ts';
import type { ServerProblem } from '../../tooling/messages.ts';
import { tooMany } from '../emails/computations/threads.ts';
import { daysFetched } from './computations/mailboxes.ts';
import { askedAgainAt, heldUntil } from './computations/reading.ts';
import type { By } from './computations/reading.ts';
import type { AccountRow, Reader } from '../model/mailbox.ts';
import { operation } from '../operation.ts';
import { asOwnerOf, prepareAs } from '../replying/prepare-proposals.ts';
import { readFolder } from './read-folder.ts';
import type { Fetching, FolderRead } from './read-folder.ts';
import { mailboxKept, mailboxesLeft, mailboxesToFetch, recordFetch } from './state/mailboxes.ts';
import { marksOf } from './state/marks.ts';
import type { UntransactedReach } from '../world.ts';

/** What a fetch brought in, and what went wrong if anything did. */
export type SyncResult = FetchResult;

export interface Sync {
  /** Fetches a mailbox, for the software unless said: a member is not held by the minute saras leaves between two fetches, and reads no more for that but from the top (decision 0065). */
  syncAccount(account: AccountRow, by?: By): Promise<SyncResult>;
  /**
   * What the software does of a mailbox that is to be fetched, when it is left so: it fetches it
   * at once, without being waited for, where it fetches on its own. What goes wrong is kept with
   * the mailbox, and logged. Where it does not (SYNC_INTERVAL_MINUTES is 0), the mailbox stays
   * to be fetched until the software, or a member, asks.
   */
  atOnce(account: AccountRow): void;
  /** Every mailbox that watches a folder, and whose host may be asked. */
  syncAll(): Promise<void>;
  /** Every mailbox of which something is left to come, and whose host may be asked. */
  syncLeft(): Promise<void>;
}

/** What the fetching is made with. It takes its transactions itself: none is held while a mailbox or the LLM is asked. */
type Dependencies = UntransactedReach;

/** How far back a mailbox is fetched, from now. */
const fetchedSince = (account: AccountRow, config: Dependencies['config']): Date => new Date(Date.now() - daysFetched(account.fetch_days, config) * 86_400_000);

/** What a fetch did: what it brought in and left, whether the folder watched was read, until when the host said to wait, and what went wrong. */
interface Fetched {
  fetched: number;
  toCome: number;
  arrived: boolean;
  wait: Date | null;
  /** How many messages its host did not hand over, and whether a folder holds more than is listed of it. */
  missed: number;
  over: boolean;
  error: ServerProblem | null;
}

const NOTHING: Fetched = { fetched: 0, toCome: 0, arrived: false, wait: null, missed: 0, over: false, error: null };

/** What a failure of the mailbox is told as: a host that says stop, by until when; anything else by its kind only in the log, the words of a mail host naming folders. */
function failed(account: AccountRow, e: unknown, so: Fetched): Fetched {
  if (e instanceof HostSaysWait) return { ...so, wait: e.until };
  log.warn('mailbox.failed', { kind: account.kind, arrived: so.arrived, ...errorKind(e) });
  // What the host said is not shown: its words name folders and accounts. Its kind is in the log, and the member is told what to check.
  return { ...so, error: problem('sync.fetchFailed') };
}

const counted = (so: Fetched, read: FolderRead): Fetched =>
  ({ ...so, fetched: so.fetched + read.fetched, toCome: so.toCome + read.left, wait: so.wait ?? read.wait, missed: so.missed + read.missed, over: so.over || read.over });

/** What the mailbox sent, after what arrived: read forward as the folder watched is, and backward once nothing is left behind of that one. */
async function sentRead(f: Fetching, watched: string, arrived: FolderRead, marks: Awaited<ReturnType<typeof marksOf>>): Promise<FolderRead | null> {
  const folder = await f.reader.sentFolder();
  if (!folder || folder === watched) return null;
  // Many emails that answer something at once: what was sent is read again from its top, rather than asked for by too many names.
  const many = tooMany(arrived.answered);
  return readFolder(f, folder, { sent: true, held: arrived.known?.behind != null, wanted: arrived.emptied || many, answered: many ? undefined : arrived.answered }, marks.get(folder));
}

/**
 * What arrived, then what the mailbox sent. What arrived is kept and counted whatever becomes of what was sent: a folder of sent
 * messages that cannot be read hides nothing of the other.
 */
async function readBoth(f: Fetching, watched: string): Promise<Fetched> {
  const marks = await f.db.transaction((tx) => marksOf(tx, f.account.id));
  const arrived = await readFolder(f, watched, { sent: false }, marks.get(watched));
  const so = counted({ ...NOTHING, arrived: true }, arrived);
  if (arrived.failure) return failed(f.account, arrived.failure, so);
  if (so.wait) return so;
  try {
    const sent = await sentRead(f, watched, arrived, marks);
    // What was sent is no email of a box: it is not counted as fetched, and what is left of it is to come all the same.
    const both = sent ? counted(so, { ...sent, fetched: 0 }) : so;
    return sent?.failure ? failed(f.account, sent.failure, both) : both;
  } catch (e) {
    return failed(f.account, e, so);
  }
}

/**
 * What a fetch says went wrong, the first of: its host said stop; it could not be read; a folder holds more than is listed of it;
 * its host did not hand over every message. The last two are logged as numbers, by kind of mailbox.
 */
function toldOf(account: AccountRow, read: Fetched): ServerProblem | null {
  if (read.over) log.warn('folder.overflowed', { kind: account.kind });
  if (read.missed) log.warn('messages.missed', { kind: account.kind, missed: read.missed });
  if (read.wait) return problem('sync.hostAsksToWait', { until: read.wait.toISOString() });
  if (read.error) return read.error;
  if (read.over) return problem('sync.folderTooLarge');
  return read.missed ? problem('sync.someNotRead', { count: read.missed }) : null;
}

/** The mailbox read on one reading of it, a failure being told and not thrown; a host that said stop, as the problem of the fetch. */
async function broughtIn({ db, mail, config }: Dependencies, account: AccountRow, folder: string, top: boolean): Promise<Fetched> {
  const reading = (reader: Reader): Promise<Fetched> => readBoth({ db, reader, account, top, since: fetchedSince(account, config), budget: config.syncMaxEmails }, folder);
  const read = await mail.providerFor(account).reading(reading).catch((e: unknown) => failed(account, e, NOTHING));
  return { ...read, error: toldOf(account, read) };
}

/** Proposals are prepared last, as the mailbox's owner, when the organisation writes them at fetch: the trigger of PrepareProposals. */
const prepared = async (deps: Dependencies, account: AccountRow): Promise<ServerProblem | null> => {
  const as = await deps.db.transaction((tx) => asOwnerOf(tx, account));
  return as.organization.automation !== 'fetch' ? null : prepareAs(deps, account, as);
};

/** A mailbox whose host is not to be asked yet is not fetched, and says until when: nothing is recorded of it. */
function held(account: AccountRow, asked: boolean): SyncResult | null {
  const hostSaidStop = decodeProblem(account.last_error)?.code === 'sync.hostAsksToWait';
  const until = heldUntil(account, { asked, hostSaidStop, now: Date.now() });
  return until ? { fetched: 0, toCome: 0, error: problem('sync.hostAsksToWait', { until: until.toISOString() }) } : null;
}

async function fetchOf(deps: Dependencies, account: AccountRow, top: boolean): Promise<SyncResult> {
  const { folder } = account;
  // Nothing is fetched until the user has said which folder to watch.
  if (!folder) return { fetched: 0, toCome: 0, error: problem('mailboxes.folderRequired') };
  const started = Date.now();
  const brought = await broughtIn(deps, account, folder, top);
  // Proposals are written for what arrived, whatever became of what was sent; the problem of the fetch is the one told.
  const unprepared = brought.arrived ? await prepared(deps, account) : null;
  const error = brought.error ?? unprepared;
  const after = askedAgainAt({ wait: brought.wait, toCome: brought.toCome, now: Date.now() });
  await deps.db.transaction((tx) => recordFetch(tx, account.id, error, after));
  log.info('mailbox.brought', { kind: account.kind, fetched: brought.fetched, toCome: brought.toCome, problem: error?.code, ms: Date.now() - started });
  return { fetched: brought.fetched, toCome: brought.toCome, error };
}

/**
 * The same, once no other server is fetching this mailbox: what that one brought in is then known, sorted and prepared, and is not
 * again. The mailbox is read anew once it is held: what another server just kept of it, until when its host waits, is what counts.
 */
async function inTurn(deps: Dependencies, account: AccountRow, by: By): Promise<SyncResult> {
  const release = await deps.db.hold(`fetch-mailbox:${account.id}`);
  try {
    const now = await deps.db.transaction((tx) => mailboxKept(tx, account.id));
    return held(now, by !== 'software') ?? (await fetchOf(deps, now, by === 'top'));
  } finally {
    await release();
  }
}

/** Every line logged while a mailbox is fetched says which, by its number: a mailbox is never named in a log. */
const fetchInTurn = (deps: Dependencies, account: AccountRow, by: By): Promise<SyncResult> => span('fetch', { mailbox: account.id, asked: by !== 'software' }, () => inTurn(deps, account, by));

const logged = (account: AccountRow) => (e: unknown) => log.error('fetch of a mailbox failed', { mailbox: account.id, error: errorMessage(e) });

export function createSync(deps: Dependencies): Sync {
  /** Mailbox -> fetch in flight on this server; whoever asks it meanwhile shares it instead of fetching twice, but from the top, which waits for it. */
  const running = new Map<number, Promise<SyncResult>>();
  const syncAccount = async (account: AccountRow, by: By = 'software'): Promise<SyncResult> => {
    if (by === 'top') await running.get(account.id)?.catch(() => undefined);
    const inFlight = running.get(account.id) ?? fetchInTurn(deps, account, by).finally(() => running.delete(account.id));
    running.set(account.id, inFlight);
    return inFlight;
  };
  const each = async (mailboxes: AccountRow[]): Promise<void> => {
    for (const account of mailboxes) await syncAccount(account).catch(logged(account));
  };
  const atOnce = (account: AccountRow): void => {
    if (deps.config.syncIntervalMinutes > 0 && account.folder) void syncAccount(account).catch(logged(account));
  };
  return { syncAccount, atOnce, syncAll: async () => each(await deps.db.transaction(mailboxesToFetch)), syncLeft: async () => each(await deps.db.transaction(mailboxesLeft)) };
}

/** Asked by the software with its token: the mailbox of this number, of whatever organisation. */
export const fetchMailbox = operation({
  name: 'FetchMailbox',
  transactionPolicy: 'within_call',
  call: async ({ db, fetching }, mailboxId: unknown): Promise<SyncResult> => fetching.syncAccount(await db.transaction((tx) => mailboxKept(tx, mailboxId))),
});
