// A stand-in of Microsoft Graph, as its documentation says it answers: a page of the messages of a
// folder, filtered and ordered by when they were received; the folder of what was sent, by its
// well-known name; and a batch of twenty calls at most. It counts what it is asked, and answers
// 429 with a Retry-After to the messages asked past what it allows a turn.
import type { Fetch } from '../../src/tooling/fetch.ts';
import { refusals } from './gmail-host.ts';
import { nothingSpent } from './mail-of-a-host.ts';
import type { Held, Spent } from './mail-of-a-host.ts';

const SENT_ID = 'sent-items-id';

const whole = (m: Held) => ({
  id: m.id,
  internetMessageId: m.messageId,
  conversationId: m.thread,
  subject: m.subject,
  receivedDateTime: m.at.toISOString(),
  from: { emailAddress: m.folder === 'sent' ? { address: 'me@corp.example' } : { name: 'Hugo Petit', address: 'hugo@client.example' } },
  toRecipients: [{ emailAddress: { address: m.folder === 'sent' ? 'hugo@client.example' : 'me@corp.example' } }],
  body: { contentType: 'text', content: `Bonjour, ${m.subject}.` },
  internetMessageHeaders: m.inReplyTo ? [{ name: 'In-Reply-To', value: m.inReplyTo }] : [],
  attachments: [],
});

const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** The filter Graph is asked: `receivedDateTime ge`, `receivedDateTime le`, `isRead eq false`. */
const matching = (filter: string) => (m: Held): boolean => {
  const bound = (op: string): number | null => (new RegExp(`receivedDateTime ${op} (\\S+)`).exec(filter) ? Date.parse(new RegExp(`receivedDateTime ${op} (\\S+)`).exec(filter)![1]!) : null);
  const [from, to] = [bound('ge'), bound('le')];
  const conversations = [...filter.matchAll(/conversationId eq '([^']+)'/g)].map(([, id]) => id);
  return (from === null || m.at.getTime() >= from) && (to === null || m.at.getTime() <= to) && (!filter.includes('isRead eq false') || !m.read) && (!conversations.length || conversations.includes(m.thread));
};

/** What the stand-in holds and counts: its messages, the folder watched, what the turn spent, and the messages it hands over whole a turn. */
interface Host {
  held: Held[];
  watched: string;
  spent: Spent;
  allowed: number;
  /** How many lists it answers a turn, and the messages it fails to hand over. */
  lists: number;
  failing: Set<string>;
}

function list(host: Host, url: URL, folder: string): Response {
  host.spent.lists += 1;
  if (host.spent.lists > host.lists) return new Response('{}', { status: 429, headers: { 'retry-after': '120' } });
  const folderOf = (m: Held): string => (m.folder === 'sent' ? SENT_ID : host.watched);
  const [top, skip] = [Number(url.searchParams.get('$top')), Number(url.searchParams.get('$skip') ?? 0)];
  const newestFirst = (url.searchParams.get('$orderby') ?? '').endsWith('desc') ? 1 : -1;
  const found = host.held.filter((m) => folderOf(m) === folder).filter(matching(url.searchParams.get('$filter') ?? '')).sort((a, b) => newestFirst * (b.at.getTime() - a.at.getTime()));
  const value = found.slice(skip, skip + top).map((m) => ({ id: m.id, internetMessageId: m.messageId, conversationId: m.thread, receivedDateTime: m.at.toISOString() }));
  url.searchParams.set('$skip', String(skip + top));
  return json({ value, ...(skip + top < found.length ? { '@odata.nextLink': url.toString() } : {}) });
}

/** One call of a batch: a message, whole, or a 429 past what the host allows a turn. */
const one = (host: Host) => ({ id, url }: { id: string; url: string }) => {
  const message = host.held.find((m) => m.id === /\/me\/messages\/([^?]+)/.exec(url)?.[1]);
  if (host.spent.read >= host.allowed) return { id, status: 429, headers: { 'Retry-After': '120' }, body: { error: { code: 'TooManyRequests' } } };
  if (!message) return { id, status: 404, body: { error: { code: 'ErrorItemNotFound' } } };
  if (host.failing.has(message.id)) return { id, status: 503, body: { error: { code: 'ServiceUnavailable' } } };
  host.spent.read += 1;
  return { id, status: 200, body: whole(message) };
};

function batch(host: Host, body: string): Response {
  const { requests } = JSON.parse(body) as { requests: { id: string; url: string }[] };
  return requests.length > 20 ? json({ error: { code: 'BadRequest', message: 'a batch holds twenty calls at most' } }, 400) : json({ responses: requests.map(one(host)) });
}

const answering = (host: Host): Fetch => async (input, init) => {
  const url = new URL(String(input));
  host.spent.calls += 1;
  if (url.pathname.endsWith('/$batch')) return batch(host, String(init?.body ?? ''));
  if (url.pathname.endsWith('/mailFolders/sentitems')) return json({ id: SENT_ID });
  const folder = /\/mailFolders\/([^/]+)\/messages$/.exec(url.pathname)?.[1];
  return folder ? list(host, url, decodeURIComponent(folder)) : json({ error: { code: 'NotFound' } }, 404);
};

export function graphHost(held: Held[], watched = 'inbox') {
  const host: Host = { held, watched, spent: nothingSpent(), allowed: Infinity, lists: Infinity, failing: new Set() };
  return {
    fetch: answering(host),
    holds: (...messages: Held[]): void => void held.push(...messages),
    turn: (): Spent => [host.spent, (host.spent = nothingSpent())][0]!,
    /** How many messages the host hands over whole a turn, from now on. */
    allows: (messages: number): void => void (host.allowed = messages),
    ...refusals(host),
  };
}
