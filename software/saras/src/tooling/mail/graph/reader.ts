// A mailbox at Microsoft, being read: a folder is listed by identifiers, forward from a mark or
// backward before a cursor, both a time; and the messages asked for are read in batches of twenty,
// which is what Graph takes in one (decision 0061). A list says the conversation of each message.
import type { IncomingEmail, ThreadHeaders } from '../../../domain/model/email.ts';
import type { Handed, Listing, Reader, Window } from '../../../domain/model/mailbox.ts';
import type { Api } from '../graph.ts';
import { PAGE, momentMark, sinceMark } from '../marks.ts';
import { HostSaysWait, waitUntil } from '../wait.ts';
import { graphToEmail } from './message.ts';
import type { GraphMessage } from './message.ts';

/** What is read of a message. */
export const SELECTED = 'id,internetMessageId,conversationId,subject,from,replyTo,toRecipients,ccRecipients,bccRecipients,receivedDateTime,body,internetMessageHeaders,isRead';

/** The folder of what was sent is addressed by its well-known name, which stays valid whatever its id. */
const SENT = '/me/mailFolders/sentitems';

/** How many calls Graph takes in one batch. */
const BATCH = 20;

type Listed = Pick<GraphMessage, 'id' | 'internetMessageId' | 'conversationId' | 'receivedDateTime'>;
interface Page {
  value?: Listed[];
  '@odata.nextLink'?: string;
}

/** One page of the identifiers of a folder, received between two times, in the order asked, with what says the conversation of each. */
function pageOf(api: Api, folder: string, { unreadOnly }: Window, between: { from: Date; to?: Date }, order: 'asc' | 'desc'): Promise<Page> {
  const within = [`receivedDateTime ge ${between.from.toISOString()}`, between.to ? `receivedDateTime le ${between.to.toISOString()}` : '', unreadOnly ? 'isRead eq false' : ''];
  const params = new URLSearchParams({ $filter: within.filter(Boolean).join(' and '), $orderby: `receivedDateTime ${order}`, $top: String(PAGE), $select: 'id,internetMessageId,conversationId,receivedDateTime' });
  return api<Page>(`/me/mailFolders/${encodeURIComponent(folder)}/messages?${params}`);
}

/** What a reading keeps for its own time: what says the thread of each message a list named. */
type Threads = Map<string, ThreadHeaders>;
const noted = (threads: Threads, page: Page): Listed[] =>
  (page.value ?? []).map((m) => (threads.set(m.id, { providerId: m.id, messageId: m.internetMessageId || null, threadId: m.conversationId || null, refs: '', inReplyTo: '' }), m));

/**
 * What entered the folder since four hours before its mark, the oldest first: one page, and the mark stands at its last message when
 * there is more. A full page that lies wholly before the mark, a burst the mark has passed, cannot reach what came after it: that is
 * asked from the mark on, in a page of its own, so that the emails after the mark are not held back by the ones before it.
 */
async function since(api: Api, threads: Threads, folder: string, mark: string, window: Window): Promise<Listing> {
  const started = momentMark();
  const page = await pageOf(api, folder, window, { from: sinceMark(window.since, mark) }, 'asc');
  const listed = noted(threads, page);
  const marked = Date.parse(mark);
  if (page['@odata.nextLink'] && listed.length && !Number.isNaN(marked) && Date.parse(listed.at(-1)!.receivedDateTime) <= marked) {
    const beyond = await pageOf(api, folder, window, { from: new Date(marked + 1) }, 'asc');
    const after = noted(threads, beyond);
    const more = Boolean(beyond['@odata.nextLink']) && after.length > 0;
    return { ids: [...listed, ...after].map((m) => m.id), end: more ? after.at(-1)!.receivedDateTime : started, more: more ? 1 : 0 };
  }
  const more = Boolean(page['@odata.nextLink']) && listed.length > 0;
  return { ids: listed.map((m) => m.id), end: more ? listed.at(-1)!.receivedDateTime : started, more: more ? 1 : 0 };
}

/** What the folder holds at a cursor and before it, the most recent first: one page, and the cursor stands under its last message when there is more. */
async function before(api: Api, threads: Threads, folder: string, cursor: string, window: Window): Promise<Listing> {
  const upTo = new Date(cursor);
  const page = await pageOf(api, folder, window, { from: window.since, to: upTo }, 'desc');
  const listed = noted(threads, page);
  if (!page['@odata.nextLink'] || !listed.length) return { ids: listed.map((m) => m.id), end: null, more: 0 };
  const end = new Date(Math.min(Date.parse(listed.at(-1)!.receivedDateTime), upTo.getTime() - 1)).toISOString();
  return { ids: listed.map((m) => m.id), end, more: 1 };
}

/** The messages of the folder that are of one of these conversations, in one page: Graph finds a message by its conversation. */
async function answered(api: Api, threads: Threads, folder: string, conversations: string[], { since }: Window): Promise<string[]> {
  if (!conversations.length) return [];
  const among = conversations.map((id) => `conversationId eq '${id.replaceAll("'", "''")}'`).join(' or ');
  const params = new URLSearchParams({ $filter: `receivedDateTime ge ${since.toISOString()} and (${among})`, $top: String(PAGE), $select: 'id,internetMessageId,conversationId,receivedDateTime' });
  return noted(threads, await api<Page>(`/me/mailFolders/${encodeURIComponent(folder)}/messages?${params}`)).map((m) => m.id);
}

interface Answer {
  status: number;
  headers?: Record<string, string>;
  body?: GraphMessage;
}

const whole = (id: string, i: number) => ({
  id: String(i),
  method: 'GET',
  url: `/me/messages/${id}?$select=${SELECTED}&$expand=attachments($select=name,contentType,size)`,
  headers: { prefer: 'outlook.body-content-type="text"' },
});

/** One batch: its answers, or until when Graph said to wait when it refused the batch itself. */
const batchOf = (api: Api, ids: string[]): Promise<{ responses: Answer[]; wait: Date | null }> =>
  api<{ responses?: Answer[] }>('/$batch', { method: 'POST', body: JSON.stringify({ requests: ids.map(whole) }) }).then(
    ({ responses = [] }) => ({ responses, wait: null }),
    (e: unknown) => (e instanceof HostSaysWait ? { responses: [], wait: e.until } : Promise.reject(e)),
  );

/** Until when an answer of a batch says to wait, when it does. */
const waitOf = (answer: Answer | undefined): Date | null => (answer ? waitUntil(answer.headers?.['Retry-After'] ?? answer.headers?.['retry-after']) : null);

/** These messages, whole, twenty to a batch: what Graph gave before it said stop, if it did, and no batch is sent after that. */
async function read(api: Api, ids: string[]): Promise<Handed> {
  const emails: IncomingEmail[] = [];
  let missed = 0;
  for (let at = 0; at < ids.length; at += BATCH) {
    const { responses, wait } = await batchOf(api, ids.slice(at, at + BATCH));
    emails.push(...responses.filter((answer) => answer.status === 200 && answer.body).map((answer) => graphToEmail(answer.body!)));
    missed += responses.filter((answer) => ![200, 404, 429].includes(answer.status)).length;
    const stopped = wait ?? waitOf(responses.find((answer) => answer.status === 429));
    if (stopped) return { emails, wait: stopped, missed };
  }
  return { emails, wait: null, missed };
}

export function readerOf(api: Api): Reader {
  const threads: Threads = new Map();
  return {
    // A time for a mark was held against no real host yet: true once the protocol of decision 0061 was run for this one (HACKING.md).
    proven: false,
    sentFolder: async () => (await api<{ id: string }>(`${SENT}?$select=id`)).id,
    top: async () => momentMark(),
    listSince: (folder, mark, window) => since(api, threads, folder, mark, window),
    listBefore: (folder, cursor, window) => before(api, threads, folder, cursor, window),
    listAnswered: (folder, { threads: conversations }, window) => answered(api, threads, folder, conversations, window),
    threadsOf: async (_folder, ids) => ids.flatMap((id) => threads.get(id) ?? []),
    read: (_folder, ids) => read(api, ids),
  };
}
