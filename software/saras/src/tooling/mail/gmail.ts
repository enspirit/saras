// Gmail through its REST API (scopes gmail.readonly + gmail.compose).
import type { IncomingEmail } from '../../domain/model/email.ts';
import type { MailFolder, MailProvider, ListQuery, NewEmails, Sender, SentAs, SentEmails, SentQuery } from '../../domain/model/mailbox.ts';
import type { OutgoingReply } from '../../domain/model/reply.ts';
import { failure } from '../errors.ts';
import type { Fetch } from '../fetch.ts';
import { gmailToEmail } from './gmail/message.ts';
import type { GmailMessage } from './gmail/message.ts';
import { buildRawReply } from './mime.ts';

const API = 'https://gmail.googleapis.com/gmail/v1/users/me';

export interface HostAccess {
  getAccessToken: () => Promise<string>;
  fetchImpl?: Fetch;
}

type Api = <T>(path: string, init?: RequestInit) => Promise<T>;

const apiWith = ({ getAccessToken, fetchImpl = fetch }: HostAccess): Api => async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const res = await fetchImpl(`${API}${path}`, { ...init, headers: { authorization: `Bearer ${await getAccessToken()}`, 'content-type': 'application/json' } });
  if (!res.ok) throw failure(`Gmail API ${res.status} on ${path.split('?')[0]}`, { status: res.status });
  return (await res.json()) as T;
};

/** System labels that are not places where mail waits for an answer. */
const HIDDEN = new Set(['SENT', 'DRAFT', 'TRASH', 'SPAM', 'CHAT', 'UNREAD']);
const rank = (id: string): number => (id === 'INBOX' ? 0 : 1);

/** In Gmail a folder is a label. */
async function listFolders(api: Api): Promise<MailFolder[]> {
  const { labels = [] } = await api<{ labels?: { id: string; name: string; type?: string }[] }>('/labels');
  return labels
    .filter((l) => !HIDDEN.has(l.id) && !l.id.startsWith('CATEGORY_'))
    .map((l): MailFolder => ({ id: l.id, name: l.id === 'INBOX' ? 'Inbox' : l.name }))
    .sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name));
}

/** Only the most recent messages are looked at, as many as the limit: older ones are not counted, and no later reading brings them. */
async function listNew(api: Api, { folder, since, unreadOnly, limit, known }: ListQuery): Promise<NewEmails> {
  const after = Math.floor(since.getTime() / 1000);
  const q = encodeURIComponent(`after:${after} -from:me${unreadOnly ? ' is:unread' : ''}`);
  const list = await api<{ messages?: { id: string }[] }>(`/messages?labelIds=${encodeURIComponent(folder)}&q=${q}&maxResults=${limit}`);
  const fresh = (list.messages || []).filter((m) => !known.has(m.id));
  const out: IncomingEmail[] = [];
  for (const { id } of fresh) out.push(gmailToEmail(await api<GmailMessage>(`/messages/${id}?format=full`)));
  return { emails: out, toCome: 0 };
}

/** The label Gmail keeps what the mailbox sent under. */
const SENT = 'SENT';

/** What the mailbox sent since a date: Gmail says the thread of each before it is read, and only those saras wants are. */
async function listSent(api: Api, { watched, since, limit, known, wanted }: SentQuery): Promise<SentEmails> {
  if (watched === SENT) return { folder: SENT, emails: [] };
  const q = encodeURIComponent(`after:${Math.floor(since.getTime() / 1000)}`);
  const list = await api<{ messages?: { id: string; threadId?: string }[] }>(`/messages?labelIds=${SENT}&q=${q}&maxResults=${limit}`);
  const fresh = (list.messages || []).filter((m) => !known.has(m.id) && wanted({ providerId: m.id, messageId: null, threadId: m.threadId || null, refs: '', inReplyTo: '' }));
  const emails: IncomingEmail[] = [];
  for (const { id } of fresh) emails.push(gmailToEmail(await api<GmailMessage>(`/messages/${id}?format=full`)));
  return { folder: SENT, emails };
}

/** The reply as Gmail takes it: the raw message, in the thread of the original. */
async function rawIn(account: Sender, reply: OutgoingReply): Promise<{ raw: string; threadId: string | undefined }> {
  const raw = await buildRawReply({ account, ...reply });
  return { raw: raw.toString('base64url'), threadId: reply.email.threadId || undefined };
}

/** Gmail says the identifier of what it sent: the message is known by it when its label gives it back. */
async function send(api: Api, account: Sender, reply: OutgoingReply): Promise<SentAs> {
  const sent = await api<{ id?: string }>('/messages/send', { method: 'POST', body: JSON.stringify(await rawIn(account, reply)) });
  return { messageId: reply.messageId, providerId: sent?.id || undefined };
}

const saveDraft = async (api: Api, account: Sender, reply: OutgoingReply): Promise<void> =>
  void (await api('/drafts', { method: 'POST', body: JSON.stringify({ message: await rawIn(account, reply) }) }));

export function createGmailProvider(account: Sender, access: HostAccess): MailProvider {
  const api = apiWith(access);
  return {
    verify: async () => void (await api('/profile')),
    listFolders: () => listFolders(api),
    listNew: (query) => listNew(api, query),
    listSent: (query) => listSent(api, query),
    send: (reply) => send(api, account, reply),
    saveDraft: (reply) => saveDraft(api, account, reply),
  };
}
