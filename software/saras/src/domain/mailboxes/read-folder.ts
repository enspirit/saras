// How a fetch reads a folder of a mailbox, the one watched or the one of what it sent: forward
// from its mark, what entered it since; then backward behind its cursor, what is left of what it
// held before (decision 0061). Each way is the same two steps, whatever the kind of mailbox: the
// mailbox lists identifiers, saras asks its database once which it keeps, and the mailbox hands
// over the others in one go. No call and no statement per email.
import { about, log } from '../../tooling/log.ts';
import { folderPseudonym } from '../../tooling/pseudonym.ts';
import { HostSaysWait } from '../../tooling/mail/wait.ts';
import { NOTHING_ANSWERED, answeredToo, nothingAnswered } from '../emails/computations/threads.ts';
import type { Answered } from '../emails/computations/threads.ts';
import { keepArrived, keptAmong, wantedAmong } from '../emails/state/fetched.ts';
import { repliedTo, startingOf } from '../rules/state/rules.ts';
import type { AccountRow, Listing, Reader, Window } from '../model/mailbox.ts';
import type { Units } from '../world.ts';
import { PAGES, startsAgain, toRead } from './computations/reading.ts';
import type { FolderKnown } from './computations/reading.ts';
import { keepKnown } from './state/marks.ts';

/** What a fetch reads a mailbox with, and how many messages it may still have handed over: fifty for the mailbox, both folders together. */
export interface Fetching {
  db: Units;
  reader: Reader;
  account: AccountRow;
  /** A member has its folders read from their top. */
  top: boolean;
  since: Date;
  budget: number;
}

/** How a folder is read: as the one of what was sent, whose reading backward waits or starts again by what became of the one watched. */
export interface As {
  sent: boolean;
  /** What is wanted of what was sent may have changed: it is read again from its top. */
  wanted?: boolean;
  /** What emails that arrived answer, which the mailbox may have sent before its mark: asked for, and nothing else. */
  answered?: Answered;
  /** Something is still left behind of the folder watched: what was sent is judged once it came. */
  held?: boolean;
}

/** What reading a folder did: how many emails it brought, how many it left, whether the host said stop, and what is known of the folder now. */
export interface FolderRead {
  fetched: number;
  left: number;
  wait: Date | null;
  /** What the emails that arrived and start a thread answer. */
  answered: Answered;
  /** How many messages the host did not hand over, without saying stop: they are passed, and found when the folder is read from its top again. */
  missed: number;
  /** Something was left behind of the folder when the fetch began, and nothing is any more. */
  emptied: boolean;
  /** The folder holds more than a fetch lists of it, and would at every fetch: not all of it is brought. */
  over: boolean;
  /** What went wrong, a host saying stop apart: what was read before is kept, and counted. */
  failure?: unknown;
  /** Nothing, where not even the top of the folder could be asked. */
  known: FolderKnown | undefined;
}

/** One list, read: whether everything it named is known now, and what it brought. */
interface Step {
  all: boolean;
  fetched: number;
  left: number;
  missed: number;
  wait: Date | null;
  answered: Answered;
}

/** A folder as its reading goes: what is known of it and what was done, kept as far as the reading went when a host refuses in the middle. */
interface Reading {
  known: FolderKnown | undefined;
  step: Step;
  restarted: boolean;
  /** What the reading backward brought. */
  found: number;
  over: boolean;
}

/** Of what a mailbox listed, what saras does not keep and, of what was sent, wants: asked of the database, and of the mailbox for what says a thread. */
async function unknownOf({ db, reader, account }: Fetching, folder: string, sent: boolean, ids: string[]): Promise<string[]> {
  if (!ids.length) return ids;
  const kept = await db.transaction((tx) => keptAmong(tx, account.id, folder, ids, sent));
  const unknown = ids.filter((id) => !kept.has(id));
  if (!sent || !unknown.length) return unknown;
  const headers = await reader.threadsOf(folder, unknown);
  const wanted = await db.transaction((tx) => wantedAmong(tx, account.id, headers));
  return unknown.filter((id) => wanted.has(id));
}

/** Has the mailbox hand over what a list named that is not kept, as far as the fetch may, and keeps it. */
async function stepOf(f: Fetching, folder: string, sent: boolean, listing: Listing): Promise<Step> {
  const { ids, left } = toRead(await unknownOf(f, folder, sent, listing.ids), new Set(), f.budget);
  const { emails, wait, missed = 0 } = ids.length ? await f.reader.read(folder, ids) : { emails: [], wait: null };
  const answered = await f.db.transaction((tx) => keepArrived(tx, f.account.id, folder, emails, sent, { starting: startingOf, replied: repliedTo }));
  f.budget -= emails.length;
  // What a host that said stop did not hand over is left to come, as what the fetch could not ask for; and what the list says is further.
  return { all: left === 0 && !wait, fetched: emails.length, left: left + (wait ? ids.length - emails.length : 0) + listing.more, missed, wait, answered };
}

const NOTHING: Step = { all: true, fetched: 0, left: 0, missed: 0, wait: null, answered: NOTHING_ANSWERED };
const sum = (a: Step, b: Step): Step => ({ all: b.all, fetched: a.fetched + b.fetched, left: a.left + b.left, missed: a.missed + b.missed, wait: a.wait ?? b.wait, answered: answeredToo(a.answered, b.answered) });

/** A folder nothing is known of, or that is not the one it was: its mark is its top, and all of it is behind. */
const fromTheTop = async (reader: Reader, folder: string, known?: FolderKnown): Promise<FolderKnown> => {
  const top = await reader.top(folder);
  return { mark: known?.mark ?? top, behind: top, wholeAt: new Date() };
};

/** Whether the folder is read from its top at every fetch: the one watched, of a mailbox that fetches only what is unread. */
const everyFetch = (f: Fetching, as: As): boolean => !as.sent && f.account.unread_only;

/** Forward: what entered the folder since its mark, the oldest first. The mark moves once all of it is known. */
async function forward(f: Fetching, folder: string, window: Window, r: Reading & { known: FolderKnown }): Promise<void> {
  const listing = await f.reader.listSince(folder, r.known.mark, window);
  if (listing.end === null) {
    r.over ||= Boolean(listing.over);
    r.known = await fromTheTop(f.reader, folder);
    return;
  }
  const step = await stepOf(f, folder, window.sent, listing);
  r.step = sum(r.step, step);
  if (step.all) r.known = { ...r.known, mark: listing.end };
}

/** Whether the reading backward starts again from the top, and the folder as it is known then. */
async function again(f: Fetching, folder: string, as: As, r: Reading & { known: FolderKnown }): Promise<void> {
  if (!startsAgain(r.known, { top: f.top, always: everyFetch(f, as), wanted: Boolean(as.wanted), proven: f.reader.proven, now: Date.now() })) return;
  r.known = await fromTheTop(f.reader, folder, r.known);
  r.restarted = !everyFetch(f, as);
}

/**
 * Backward: what the folder holds behind its cursor, the most recent first, a few lists at most. The cursor moves once a list is
 * all known. A window too large for the lists of one fetch is listed further by the next; but for a folder read from its top at
 * every fetch, which would never get further: that one is said too large, and nothing of it waits.
 */
async function backward(f: Fetching, folder: string, window: Window, as: As, r: Reading & { known: FolderKnown }): Promise<void> {
  // What a list says is further is what the next list names: it is counted once, for the last list asked.
  let further = 0;
  for (let page = 0; r.known.behind !== null && page < PAGES && r.step.all; page += 1) {
    const listing = await f.reader.listBefore(folder, r.known.behind, window);
    const step = await stepOf(f, folder, window.sent, listing);
    [r.step, r.found] = [sum({ ...r.step, left: r.step.left - further }, step), r.found + step.fetched];
    further = listing.more;
    if (step.all) r.known = { ...r.known, behind: listing.end };
  }
  if (r.known.behind === null || !r.step.all) return;
  if (everyFetch(f, as)) [r.known, r.over, r.step] = [{ ...r.known, behind: null }, true, { ...r.step, left: r.step.left - further }];
  else r.step = { ...r.step, left: r.step.left || 1 };
}

/**
 * What emails that arrived answer, asked of the folder of what was sent in one question: the mark has passed a message that was
 * wanted by nothing then, and is now. Not where the folder is read from its top anyway, which finds it.
 */
async function answeredIn(f: Fetching, folder: string, as: As, window: Window, r: Reading & { known: FolderKnown }): Promise<void> {
  if (!as.answered || nothingAnswered(as.answered) || r.known.behind !== null) return;
  const ids = await f.reader.listAnswered(folder, as.answered, window).catch((e: unknown) => (e instanceof HostSaysWait ? Promise.reject(e) : null));
  if (!ids) log.warn('sent.unanswerable', { kind: f.account.kind });
  const step = ids ? await stepOf(f, folder, true, { ids, end: null, more: 0 }) : { ...NOTHING, all: false };
  r.step = { ...sum(r.step, step), all: r.step.all };
  // What could not be asked for, or read, in this fetch is not asked for again: the folder is read from its top instead, which finds it.
  if (!step.all) r.known = await fromTheTop(f.reader, folder, r.known);
}

/** The folder read both ways, as far as its host lets: a host that said stop is not asked anything more. */
async function bothWays(f: Fetching, folder: string, as: As, window: Window, r: Reading): Promise<void> {
  if (r.known) {
    await forward(f, folder, window, r as Reading & { known: FolderKnown });
    if (r.step.wait) return;
    await again(f, folder, as, r as Reading & { known: FolderKnown });
    await answeredIn(f, folder, as, window, r as Reading & { known: FolderKnown });
  } else r.known = await fromTheTop(f.reader, folder);
  // Held, what was sent counts nothing to come: what is left of the folder watched already says that the mailbox is fetched again.
  if (!as.held) await backward(f, folder, window, as, r as Reading & { known: FolderKnown });
}

/** What is known of the folder is kept; and said, by number, when it is not, the mailbox having changed while it was read. */
async function keep(f: Fetching, folder: string, as: As, known: FolderKnown): Promise<void> {
  const kept = await f.db.transaction((tx) => keepKnown(tx, f.account, folder, known));
  if (!kept) log.info('folder.discarded', { sent: as.sent });
}

/** What the mark did not see: said as a number, by kind of mailbox, each time a folder was read again from its top (decision 0061). */
const told = (f: Fetching, as: As, r: Reading): void => { if (r.restarted) log.info('folder.restarted', { kind: f.account.kind, sent: as.sent, found: r.found }); };

/** Reads a folder, its lines named by its pseudonym (decision 0062). A host's refusal in the middle keeps what was read before it, and the mark and cursor stand where the reading went. */
export const readFolder = (f: Fetching, folder: string, as: As, was: FolderKnown | undefined): Promise<FolderRead> =>
  about({ folder: folderPseudonym(f.account.id, folder) }, () => readTheFolder(f, folder, as, was));

async function readTheFolder(f: Fetching, folder: string, as: As, was: FolderKnown | undefined): Promise<FolderRead> {
  const window: Window = { since: f.since, unreadOnly: everyFetch(f, as), sent: as.sent };
  const r: Reading = { known: was, step: NOTHING, restarted: false, found: 0, over: false };
  const refused: unknown = await bothWays(f, folder, as, window, r).then(() => undefined, (e: unknown) => e ?? new Error('unknown'));
  if (r.known) await keep(f, folder, as, r.known);
  told(f, as, r);
  const stopped = refused instanceof HostSaysWait ? refused.until : null;
  return { ...r.step, wait: r.step.wait ?? stopped, emptied: Boolean(was?.behind) && r.known?.behind === null, over: r.over, failure: stopped ? undefined : refused, known: r.known };
}
