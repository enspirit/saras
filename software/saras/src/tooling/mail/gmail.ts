// Gmail through its REST API (scopes gmail.readonly + gmail.compose; gmail.modify, where the member granted it, for what becomes of its
// emails: decisions 0098, 0100).
import type { MailFolder, MailProvider, Sender, SentAs } from '../../domain/model/mailbox.ts';
import type { OutgoingReply } from '../../domain/model/reply.ts';
import { failure } from '../errors.ts';
import type { Fetch } from '../fetch.ts';
import { files } from './gmail/attachment.ts';
import { change, mark } from './gmail/change.ts';
import { readerOf } from './gmail/reader.ts';
import { related, UPLOAD } from './gmail/upload.ts';
import type { OutgoingNewEmail } from '../../domain/model/new-email.ts';
import { buildRawNewEmail, buildRawReply } from './mime.ts';
import { HostSaysWait, saysStop, waitUntil } from './wait.ts';

const API = 'https://gmail.googleapis.com/gmail/v1/users/me';

export interface HostAccess {
  getAccessToken: () => Promise<string>;
  fetchImpl?: Fetch;
}

/** Calls the API: a path of it, or the whole address of its upload; `type` says what the body is, when it is not JSON. */
export type Api = <T>(path: string, init?: RequestInit, type?: string) => Promise<T>;

const apiWith = ({ getAccessToken, fetchImpl = fetch }: HostAccess): Api => async <T>(path: string, init: RequestInit = {}, type = 'application/json'): Promise<T> => {
  const res = await fetchImpl(path.startsWith('https://') ? path : `${API}${path}`, { ...init, headers: { authorization: `Bearer ${await getAccessToken()}`, 'content-type': type } });
  // What changes and says nothing back (a batch of changes) answers with an empty body.
  if (res.ok) return (await res.text().then((text) => (text ? JSON.parse(text) : {}))) as T;
  if (saysStop(res.status, await res.text().catch(() => ''))) throw new HostSaysWait(waitUntil(res.headers.get('retry-after')));
  throw failure(`Gmail API ${res.status} on ${path.split('?')[0]}`, { status: res.status });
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

interface Sent {
  id?: string;
  threadId?: string;
}

/**
 * Hands a raw message to Gmail, in the thread it says when it is a reply. One that carries files goes in bytes to the upload
 * address, which takes what a message with files weighs; one that carries none goes as text in JSON, as it always did.
 */
function hand(api: Api, raw: Buffer, threadId: string | undefined, files: number): Promise<Sent> {
  if (!files) return api<Sent>('/messages/send', { method: 'POST', body: JSON.stringify({ raw: raw.toString('base64url'), threadId }) });
  const { type, body } = related(threadId ? { threadId } : {}, raw);
  return api<Sent>(UPLOAD, { method: 'POST', body: new Uint8Array(body) }, type);
}

/**
 * The reply, in the thread of the original. Gmail reads who a message goes to in its headers, Bcc included, and delivers it
 * without that one: so the message names the blind copies. Gmail says the identifier of what it sent: the message is known by
 * it when its label gives it back.
 */
async function send(api: Api, account: Sender, reply: OutgoingReply): Promise<SentAs> {
  const raw = await buildRawReply({ account, ...reply }, { namingBcc: true });
  const sent = await hand(api, raw, reply.email.threadId || undefined, reply.files.length);
  return { messageId: reply.messageId, providerId: sent?.id || undefined };
}

/** An email that answers none: Gmail puts it in a thread of its own, and says which. */
async function begin(api: Api, account: Sender, email: OutgoingNewEmail): Promise<SentAs> {
  const raw = await buildRawNewEmail({ account, ...email }, { namingBcc: true });
  const sent = await hand(api, raw, undefined, email.files.length);
  return { messageId: email.messageId, providerId: sent?.id || undefined, threadId: sent?.threadId || undefined };
}

export function createGmailProvider(account: Sender, access: HostAccess): MailProvider {
  const api = apiWith(access);
  return {
    verify: async () => void (await api('/profile')),
    listFolders: () => listFolders(api),
    reading: (fn) => fn(readerOf(api, access)),
    send: (reply) => send(api, account, reply),
    begin: (email) => begin(api, account, email),
    change: (moves) => change(api, moves),
    mark: (marking) => mark(api, marking),
    files: (email, wanted) => files(api, email, wanted),
  };
}
