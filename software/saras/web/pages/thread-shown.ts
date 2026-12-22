// A thread as its address shows it. After its `?`, the address names the emails unfolded (the latest
// by default), the reply being written (none: the reply area is closed, unless a draft of the reader
// waits, which it opens on, its email unfolded), and whether the middle of
// a long thread shows. The reply being written is the one that goes on with the thread, at its end
// (`reply=end`: it answers the latest email received), or the reply to one email, under it (`reply=12`);
// `to=all` opens it addressed to everyone the email went to. Everything the reader does to the view is a change of address:
// the way back undoes it, and a link opens the thread as it was sent.

import { isUs } from '../../shared/email.ts';
import type { EmailSummary, EmailWithItsReply } from '../../shared/email.ts';
import { emailAhead, readEmail } from '../api/emails.ts';
import { readThread, threadAhead } from '../api/threads.ts';
import { heldForNext } from '../ahead.ts';
import { route, showPage } from '../navigation.ts';
import { me } from '../session.ts';
import { changedSince } from './since.ts';
import type { Forwarding } from './forwarding.ts';

/** What the address says after its `?`: the reply being written, and that every email of the thread is a row. */
export const ANSWERED = 'reply';
const WHOLE = 'all';

/** The reply that goes on with the thread: written at its end, to the latest email received. */
export const AT_END = 'end' as const;

/** What the address says of a reply to all: it opens addressed to everyone the email went to. */
const TO = 'to';
const ALL = 'all';

/** The address of a thread shown with these emails unfolded (none named: the latest, as a thread opens), and `more` said after its `?`. */
export type HrefOf = (opened: number[] | null, more?: Record<string, string>) => string;

/** Where a thread is read from, a board: it says the address of the thread there, whether a reply is written from there to a thread standing in a step, and where an email is forwarded. */
export interface ReadFrom {
  hrefOf: HrefOf;
  /** The address of the board with no thread open. */
  closed: string;
  replies: (status: unknown) => boolean;
  /** Where a forward is written: none where the member has no mailbox to write from. */
  forwards?: Forwarding;
}

/** What the address may say otherwise of the thread it shows: what is left out stays as it is. */
export interface Otherwise {
  /** The emails unfolded; `null` names none, and the latest is: the thread as it opens. */
  open?: number[] | null;
  /** The email whose reply is written under it; `end` for the reply written at the end of the thread; `null` closes the reply area. */
  answered?: number | typeof AT_END | null;
  /** Whether the reply opens addressed to everyone the email went to. */
  toAll?: boolean;
  whole?: boolean;
}

/** A thread as it is shown: its emails, those unfolded, those read whole, the latest received, and the address of the same thread shown otherwise. */
export interface Shown {
  emails: EmailSummary[];
  open: Set<number>;
  full: Map<number, EmailWithItsReply>;
  /** The latest email received: it gives the thread its attributes and its step, and is the one a reply answers unless another is chosen. */
  latest: EmailWithItsReply;
  /** The email whose reply is being written; none while the reply area is closed. */
  answered: EmailWithItsReply | null;
  /** Whether that reply is written at the end of the thread, rather than under the email it answers. */
  atEnd: boolean;
  /** Whether that reply opens addressed to everyone the email went to: Reply all asked for it. */
  toAll: boolean;
  /** Whether every email is a row, the middle of a long thread too. */
  whole: boolean;
  /** Whether a reply is written to a thread standing in this step, where this one is read from. */
  replies: (status: unknown) => boolean;
  at: (otherwise: Otherwise) => string;
}

/** Goes to an address, or shows the page again when it is the one already shown, which an address that does not change would not do. */
export const showAt = (href: string): void => {
  if (location.hash === href) showPage();
  else location.hash = href;
};

const hrefTo = (hrefOf: HrefOf, { open, answered, toAll, whole }: Required<Otherwise>): string =>
  hrefOf(open, { ...(answered ? { [ANSWERED]: String(answered) } : {}), ...(answered && toAll ? { [TO]: ALL } : {}), ...(whole ? { [WHOLE]: '1' } : {}) });

/** What an address says of the emails of a thread: those unfolded, the latest received, the one answered, and all of those read whole. */
interface Named {
  open: Set<number>;
  latest: number;
  atEnd: boolean;
  answered: number | null;
  whole: number[];
}

/** The emails written since the moment highlighted, the oldest first; none while nothing is. */
export function sinceTheMoment<E extends Pick<EmailSummary, 'id' | 'date'>>(emails: E[]): E[] {
  const since = changedSince();
  return since ? emails.filter((e) => new Date(e.date) > since) : [];
}

/**
 * What the address says of a thread's emails. Those unfolded are those named, else the latest and every one written since the moment highlighted: an empty list is every email folded, and stays so.
 * The email answered is the latest received when the reply goes on with the thread, else the one the address names, when it is one received:
 * a sent reply is not an answer to itself, unless the thread holds nothing else.
 * Read whole: the latest received, the email answered, those unfolded, and those a draft waits for or a reply is leaving for, whose first words their row says.
 */
function namedIn(emails: EmailSummary[], opened: number[] | null, query: URLSearchParams): Named {
  const last = emails[emails.length - 1]!;
  const open = new Set(opened ?? [...sinceTheMoment(emails).map((e) => e.id), last.id]);
  const received = emails.filter((e) => !isUs(e));
  const latest = (received[received.length - 1] ?? last).id;
  const [atEnd, named] = [query.get(ANSWERED) === AT_END, Number(query.get(ANSWERED))];
  const answered = atEnd ? latest : (emails.find((e) => e.id === named && (!isUs(e) || e.id === latest))?.id ?? null);
  const drafted = emails.filter((e) => e.replyMode === 'draft' || e.replyMode === 'leaving').map((e) => e.id);
  return { open, latest, atEnd, answered, whole: [...new Set([latest, ...(answered ? [answered] : []), ...drafted, ...open])] };
}

/** A thread as it was read: its emails, those read whole so far, and when the server said them. */
interface ThreadRead {
  threadId: number;
  emails: EmailSummary[];
  full: Map<number, EmailWithItsReply>;
  readAt: number;
}

/** How long a thread read answers for the pages that show it otherwise, in milliseconds: as long as its board (board-threads.ts). */
const HELD_FOR = 60_000;

/** The thread on screen, held for the pages that show it otherwise; forgotten by any operation, and by a page asked to be shown again (../ahead.ts). */
const onScreen = heldForNext<ThreadRead>();

/** The thread on screen, when it is this one and was read a moment ago. */
function heldOf(threadId: number): ThreadRead | null {
  const held = onScreen.get();
  return held && held.threadId === threadId && Date.now() - held.readAt < HELD_FOR ? held : null;
}

/**
 * The emails of a thread, for the page that shows it: those on screen when it is the thread already shown, an email of it unfolded or its
 * reply area opened, which change the address and not the thread; the server's otherwise.
 */
export async function threadRead(threadId: number): Promise<EmailSummary[]> {
  const held = heldOf(threadId);
  if (held) return held.emails;
  const emails = await readThread(threadId);
  onScreen.set({ threadId, emails, full: new Map(), readAt: Date.now() });
  return emails;
}

/** An email read whole, for the page that shows its thread: the one on screen when that thread is, the server's otherwise, held in its turn. */
async function wholeOf(id: number, emails: EmailSummary[]): Promise<EmailWithItsReply> {
  const held = onScreen.get();
  const full = held?.emails === emails ? held.full : null;
  const email = full?.get(id) ?? (await readEmail(id));
  full?.set(id, email);
  return email;
}

/** Whether the draft kept for an email is the reader's to finish, where a reply is written: a colleague's waits on its row, for them to take up. */
const mineToFinish = ({ reply, status }: EmailWithItsReply, replies: ReadFrom['replies']): boolean =>
  reply?.mode === 'draft' && (!reply.by || reply.by === me().email) && replies(status);

/** The email a thread opens answering when its address names none: the last a draft of the reader waits for, so that it is written on at once. */
function resumedIn(emails: EmailSummary[], full: Map<number, EmailWithItsReply>, latest: number, replies: ReadFrom['replies']): number | null {
  if (route().query.has(ANSWERED)) return null;
  const waits = (e: EmailSummary): boolean => e.replyMode === 'draft' && (!isUs(e) || e.id === latest) && mineToFinish(full.get(e.id)!, replies);
  return emails.findLast(waits)?.id ?? null;
}

/**
 * A thread as the address shows it: its emails, and those the address has read whole. Where it names no reply, the reply area opens on the draft
 * of the reader, under the email it answers, unfolded beside the others; at the end of the thread for the latest received.
 */
export async function shownOf(emails: EmailSummary[], opened: number[] | null, { hrefOf, replies }: ReadFrom): Promise<Shown> {
  const { query } = route();
  const { open, latest, atEnd: named, answered: asked, whole } = namedIn(emails, opened, query);
  const loaded = await Promise.all(whole.map((id) => wholeOf(id, emails)));
  const full = new Map(loaded.map((e) => [e.id, e] as const));
  const resumed = resumedIn(emails, full, latest, replies);
  if (resumed && !opened) open.add(resumed);
  const [answered, atEnd] = [asked ?? resumed, named || resumed === latest];
  const now = { open: [...open], answered: atEnd ? AT_END : answered, toAll: query.get(TO) === ALL, whole: query.has(WHOLE) };
  return { emails, open, full, latest: full.get(latest)!, answered: answered ? full.get(answered)! : null, atEnd, toAll: now.toAll, whole: now.whole, replies, at: (otherwise) => hrefTo(hrefOf, { ...now, ...otherwise }) };
}

/** What is asked ahead says its failure to the page that reads it, not here. */
const unsaid = (): void => {};

/**
 * A thread is about to be shown: it is asked of the server now, with the emails its page will read whole, so that the page finds them read (../ahead.ts).
 * `latest`, the latest email it received when a card says it, is asked with the thread rather than after it. Without more, the thread is read as a card opens it.
 * Of the thread on screen, only the emails not read whole yet are asked.
 */
export function threadComing(threadId: number, latest?: number, opened: number[] | null = null, query: URLSearchParams = new URLSearchParams()): void {
  const held = heldOf(threadId);
  if (held) return namedIn(held.emails, opened, query).whole.filter((id) => !held.full.has(id)).forEach((id) => void emailAhead(id).catch(unsaid));
  if (latest) void emailAhead(latest).catch(unsaid);
  void threadAhead(threadId).then((emails) => emails.length && namedIn(emails, opened, query).whole.forEach((id) => void emailAhead(id).catch(unsaid)), unsaid);
}
