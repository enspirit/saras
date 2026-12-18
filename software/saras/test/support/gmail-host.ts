// A stand-in of the Gmail API, as its documentation says it answers: a list of identifiers, most
// recent first, by pages; a message, lightly or whole; and a batch, counted as its calls. It
// counts what it is asked in Google's quota units, and refuses what goes past the units it allows
// a turn, as Google does past 6,000 a minute for a mailbox.
import type { Fetch } from '../../src/tooling/fetch.ts';
import { nothingSpent } from './mail-of-a-host.ts';
import type { Held, Spent } from './mail-of-a-host.ts';

/** What Google counts a call as: https://developers.google.com/workspace/gmail/api/reference/quota */
const UNITS = { list: 5, light: 20, whole: 60 };

const b64 = (text: string): string => Buffer.from(text).toString('base64url');
const header = (name: string, value: string | undefined) => (value ? [{ name, value }] : []);

/** What Gmail calls `from:me`: what the mailbox's own address wrote. */
const isFromMe = (m: Held): boolean => m.folder === 'sent' || Boolean(m.fromMe);

const whole = (m: Held) => ({
  id: m.id,
  threadId: m.thread,
  internalDate: String(m.at.getTime()),
  payload: {
    mimeType: 'text/plain',
    headers: [
      ...header('From', isFromMe(m) ? 'me@corp.example' : '"Hugo Petit" <hugo@client.example>'),
      ...header('To', m.folder === 'sent' ? 'hugo@client.example' : 'me@corp.example'),
      ...header('Subject', m.subject), ...header('Message-ID', m.messageId), ...header('In-Reply-To', m.inReplyTo),
    ],
    body: { data: b64(`Bonjour, ${m.subject}.`) },
  },
});

const json = (body: unknown, status = 200, headers: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

/** The terms of a search Gmail is asked: `after:`, `before:` (in seconds), `is:unread`, `-from:me`. */
const matching = (q: string) => (m: Held): boolean => {
  const term = (name: string): number | null => (new RegExp(`${name}:(\\d+)`).exec(q) ? Number(new RegExp(`${name}:(\\d+)`).exec(q)![1]) * 1000 : null);
  const [after, before] = [term('after'), term('before')];
  // Gmail names a Message-ID with or without its angle brackets.
  const named = [...q.matchAll(/rfc822msgid:([^\s}]+)/g)].map(([, id]) => id!.replace(/[<>]/g, ''));
  return (after === null || m.at.getTime() >= after) && (before === null || m.at.getTime() < before) && (!q.includes('is:unread') || !m.read) && (!q.includes('-from:me') || !isFromMe(m)) && (!named.length || named.includes(m.messageId.replace(/[<>]/g, '')));
};

/** What the stand-in holds and counts: its messages, the label of the folder watched, what the turn spent, and the units it allows a turn. */
interface Host {
  held: Held[];
  watched: string;
  spent: Spent;
  allowed: number;
  /** How many lists it answers a turn, and the messages it fails to hand over. */
  lists: number;
  failing: Set<string>;
  /** What it was asked to change, a batch at a time: the labels taken off and given (decision 0091). */
  changed: unknown[];
}

/** Spends units, unless that goes past what the host allows a turn. */
const spend = (host: Host, units: number): boolean => (host.spent.units + units > host.allowed ? false : ((host.spent.units += units), true));

function list(host: Host, url: URL): Response {
  host.spent.lists += 1;
  if (host.spent.lists > host.lists) return json({ error: { code: 429 } }, 429, { 'retry-after': '120' });
  spend(host, UNITS.list);
  const labelOf = (m: Held): string => (m.folder === 'sent' ? 'SENT' : host.watched);
  const [size, from] = [Number(url.searchParams.get('maxResults')), Number(url.searchParams.get('pageToken') ?? 0)];
  const found = host.held.filter((m) => !url.searchParams.has('labelIds') || labelOf(m) === url.searchParams.get('labelIds')).filter(matching(url.searchParams.get('q') ?? '')).sort((a, b) => b.at.getTime() - a.at.getTime());
  const page = found.slice(from, from + size).map((m) => ({ id: m.id, threadId: m.thread }));
  return json({ messages: page, resultSizeEstimate: found.length, ...(from + size < found.length ? { nextPageToken: String(from + size) } : {}) });
}

/** One message, as a call of its own or as a part of a batch: its status and what it holds. */
function one(host: Host, path: string): { status: number; body: unknown } {
  const [, id, format] = /\/messages\/([^?]+)\?format=(\w+)/.exec(path) ?? [];
  const message = host.held.find((m) => m.id === id);
  if (!spend(host, format === 'full' ? UNITS.whole : UNITS.light)) return { status: 429, body: { error: { code: 429, message: 'rateLimitExceeded' } } };
  if (!message) return { status: 404, body: { error: { code: 404 } } };
  if (host.failing.has(message.id)) return { status: 500, body: { error: { code: 500 } } };
  if (format === 'full') host.spent.read += 1;
  return { status: 200, body: format === 'full' ? whole(message) : { id, threadId: message.thread, internalDate: String(message.at.getTime()) } };
}

function batch(host: Host, body: string): Response {
  const answers = [...body.matchAll(/^GET (\S+)/gm)].map(([, path]) => one(host, path!));
  const parts = answers.map(({ status, body: holds }, i) => `--answers\r\nContent-Type: application/http\r\nContent-ID: <response-call-${i}>\r\n\r\nHTTP/1.1 ${status} ${status === 200 ? 'OK' : 'Refused'}\r\nContent-Type: application/json${status === 429 ? '\r\nRetry-After: 120' : ''}\r\n\r\n${JSON.stringify(holds)}\r\n`);
  return new Response(`${parts.join('')}--answers--`, { status: 200, headers: { 'content-type': 'multipart/mixed; boundary=answers' } });
}

const answering = (host: Host): Fetch => async (input, init) => {
  const url = new URL(String(input));
  host.spent.calls += 1;
  if (url.pathname === '/batch/gmail/v1') return batch(host, String(init?.body ?? ''));
  if (url.pathname.endsWith('/messages')) return list(host, url);
  if (url.pathname.endsWith('/messages/batchModify')) return (host.changed.push(JSON.parse(String(init?.body))), new Response(null, { status: 204 }));
  const { status, body } = one(host, `${url.pathname}${url.search}`);
  return json(body, status, status === 429 ? { 'retry-after': '120' } : {});
};

/** What a test has a host refuse: every list after so many a turn, and the messages it fails to hand over. */
export const refusals = (host: { lists: number; failing: Set<string> }) => ({
  allowsLists: (lists: number): void => void (host.lists = lists),
  fails: (...ids: string[]): void => void (host.failing = new Set(ids)),
});

export function gmailHost(held: Held[], watched = 'INBOX') {
  const host: Host = { held, watched, spent: nothingSpent(), allowed: Infinity, lists: Infinity, failing: new Set(), changed: [] };
  return {
    fetch: answering(host),
    holds: (...messages: Held[]): void => void held.push(...messages),
    /** What was asked since the last turn. */
    turn: (): Spent => [host.spent, (host.spent = nothingSpent())][0]!,
    /** What it was asked to change. */
    changed: (): unknown[] => host.changed,
    /** How many units the host allows a turn, from now on. */
    allows: (units: number): void => void (host.allowed = units),
    ...refusals(host),
  };
}
