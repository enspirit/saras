// A mailbox at Google, being read: a label is listed by identifiers, forward from a mark or
// backward before a cursor, both a time; and the messages asked for are read in one batch
// (decision 0061). A list says the thread of each message, so nothing more is asked to know it.
import type { ThreadHeaders } from '../../../domain/model/email.ts';
import type { Handed, Listing, Reader, Window } from '../../../domain/model/mailbox.ts';
import { PAGE, momentMark, sinceMark } from '../marks.ts';
import { batched } from './batch.ts';
import { gmailToEmail } from './message.ts';
import type { GmailMessage } from './message.ts';
import type { Api, HostAccess } from '../gmail.ts';

/** The label Gmail keeps what the mailbox sent under. */
export const SENT = 'SENT';

/** How many pages a list forward follows: beyond, too much entered the folder to list it from its mark, and it is read backward from its top. */
const PAGES_FORWARD = 4;

interface Listed {
  id: string;
  threadId?: string;
}
interface Page {
  messages?: Listed[];
  nextPageToken?: string;
  resultSizeEstimate?: number;
}

const seconds = (date: Date): number => Math.floor(date.getTime() / 1000);

/**
 * What Gmail is asked: after a time, before another, and unread only when the mailbox says so. Whoever wrote it: what the mailbox's
 * own address wrote to it (a scanner, an application sending in its name) arrived as any email does, and a copy of what it sent is
 * told ours by its Message-ID (doc/7-us-and-them.md).
 */
const asked = ({ unreadOnly }: Window, after: Date, before?: Date): string =>
  [`after:${seconds(after)}`, before ? `before:${seconds(before) + 1}` : '', unreadOnly ? 'is:unread' : ''].filter(Boolean).join(' ');

const pageOf = (api: Api, label: string, q: string, token = ''): Promise<Page> =>
  api<Page>(`/messages?labelIds=${encodeURIComponent(label)}&q=${encodeURIComponent(q)}&maxResults=${PAGE}${token ? `&pageToken=${encodeURIComponent(token)}` : ''}`);

/** What a reading keeps for its own time: the thread of each message a list named. */
type Threads = Map<string, string>;
const noted = (threads: Threads, page: Page): Listed[] => (page.messages ?? []).map((m) => (threads.set(m.id, m.threadId ?? ''), m));

/** What entered the label since four hours before its mark, the oldest first: Gmail lists the most recent first, so every page is asked for. */
async function since(api: Api, threads: Threads, label: string, mark: string, window: Window): Promise<Listing> {
  const end = momentMark();
  const q = asked(window, sinceMark(window.since, mark));
  const listed: Listed[] = [];
  let page = await pageOf(api, label, q);
  for (let n = 1; ; n += 1) {
    listed.push(...noted(threads, page));
    if (!page.nextPageToken) return { ids: listed.map((m) => m.id).reverse(), end, more: 0 };
    if (n === PAGES_FORWARD) return { ids: [], end: null, more: 0, over: true };
    page = await pageOf(api, label, q, page.nextPageToken);
  }
}

/** When Gmail received a message, read lightly: where the cursor stands after a page that is full. One second earlier at least than where it stood. */
async function receivedBy(api: Api, id: string, cursor: Date): Promise<string> {
  const { internalDate } = await api<GmailMessage>(`/messages/${id}?format=minimal`);
  return new Date(Math.min(Number(internalDate) || 0, cursor.getTime() - 1000)).toISOString();
}

/** What the label holds at a cursor and before it, the most recent first: one page, and where the cursor stands after it when there is more. */
async function before(api: Api, threads: Threads, label: string, cursor: string, window: Window): Promise<Listing> {
  const upTo = new Date(cursor);
  const page = await pageOf(api, label, asked(window, window.since, upTo));
  const listed = noted(threads, page);
  if (!page.nextPageToken || !listed.length) return { ids: listed.map((m) => m.id), end: null, more: 0 };
  const end = await receivedBy(api, listed.at(-1)!.id, upTo);
  return { ids: listed.map((m) => m.id), end, more: Math.max((page.resultSizeEstimate ?? 0) - listed.length, 1) };
}

/** The messages of the label that have one of these Message-IDs, in one list: Gmail finds a message by it (`rfc822msgid:`). */
async function answered(api: Api, threads: Threads, label: string, messages: string[], window: Window): Promise<string[]> {
  if (!messages.length) return [];
  const named = messages.map((id) => `rfc822msgid:${id.replace(/[\s{}()"]/g, '')}`).join(' ');
  const page = await pageOf(api, label, `after:${seconds(window.since)} {${named}}`);
  return noted(threads, page).map((m) => m.id);
}

const threadOf = (threads: Threads, id: string): ThreadHeaders => ({ providerId: id, messageId: null, threadId: threads.get(id) || null, refs: '', inReplyTo: '' });

/** These messages, whole, in one batch: what Google gave before it said stop, if it did. */
async function read(access: HostAccess, ids: string[]): Promise<Handed> {
  if (!ids.length) return { emails: [], wait: null };
  const { got, wait, missed } = await batched<GmailMessage>(access, ids.map((id) => `/gmail/v1/users/me/messages/${id}?format=full`));
  return { emails: got.map(gmailToEmail), wait, missed };
}

export function readerOf(api: Api, access: HostAccess): Reader {
  const threads: Threads = new Map();
  return {
    // A time for a mark was held against no real host yet: true once the protocol of decision 0061 was run for this one (HACKING.md).
    proven: false,
    sentFolder: async () => SENT,
    top: async () => momentMark(),
    listSince: (folder, mark, window) => since(api, threads, folder, mark, window),
    listBefore: (folder, cursor, window) => before(api, threads, folder, cursor, window),
    listAnswered: (folder, { messages }, window) => answered(api, threads, folder, messages, window),
    threadsOf: async (_folder, ids) => ids.map((id) => threadOf(threads, id)),
    read: (_folder, ids) => read(access, ids),
  };
}
