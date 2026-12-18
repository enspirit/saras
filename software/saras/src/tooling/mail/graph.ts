// Outlook / Microsoft 365 through Microsoft Graph (scopes Mail.ReadWrite + Mail.Send): Mail.ReadWrite also marks read and moves (decision 0098).
import type { MailFolder, MailProvider, Sender, SentAs } from '../../domain/model/mailbox.ts';
import type { OutgoingNewEmail } from '../../domain/model/new-email.ts';
import type { OutgoingReply } from '../../domain/model/reply.ts';
import { failure } from '../errors.ts';
import type { Fetch } from '../fetch.ts';
import type { HostAccess } from './gmail.ts';
import { attach } from './graph/attaching.ts';
import { injectReplyHtml, toRecipients } from './graph/message.ts';
import { change, mark } from './graph/change.ts';
import { readerOf } from './graph/reader.ts';
import { HostSaysWait, waitUntil } from './wait.ts';
import type { GraphMessage } from './graph/message.ts';

const API = 'https://graph.microsoft.com/v1.0';

/** Calls the API. Resolves to null for the bodiless answers (202, 204). */
export type Api = <T>(path: string, init?: RequestInit, extraHeaders?: Record<string, string>) => Promise<T>;

const apiWith = ({ getAccessToken, fetchImpl = fetch }: HostAccess): Api => async <T>(path: string, init: RequestInit = {}, extraHeaders: Record<string, string> = {}): Promise<T> => {
  const headers = { authorization: `Bearer ${await getAccessToken()}`, 'content-type': 'application/json', ...extraHeaders };
  const res = await fetchImpl(`${API}${path}`, { ...init, headers });
  if (res.status === 429) throw new HostSaysWait(waitUntil(res.headers.get('retry-after')));
  if (!res.ok) throw failure(`Microsoft Graph ${res.status} on ${path.split('?')[0]}`, { status: res.status });
  return (res.status === 202 || res.status === 204 ? null : await res.json()) as T;
};

interface GraphFolder {
  id: string;
  displayName: string;
}

/** Top-level folders only. The inbox is addressed by its well-known name, which stays valid whatever its id. */
async function listFolders(api: Api): Promise<MailFolder[]> {
  const page = await api<{ value?: GraphFolder[] }>('/me/mailFolders?$top=100&$select=id,displayName');
  const inbox = await api<GraphFolder>('/me/mailFolders/inbox?$select=id,displayName');
  const others = (page.value || []).filter((f) => f.id !== inbox.id).sort((a, b) => a.displayName.localeCompare(b.displayName));
  return [{ id: 'inbox', name: inbox.displayName }, ...others.map((f) => ({ id: f.id, name: f.displayName }))];
}

/** Graph, as a message is handed to it: its API, and what reaches the address it gives for a large file. */
interface Reach {
  api: Api;
  fetchImpl: Fetch;
}

/**
 * The draft leaves with its files. One that could not be completed or sent is taken out of the mailbox again, so that no
 * half-written draft is left there for the member to find; that the mailbox refuses even that changes nothing of the failure.
 */
async function leaveWith({ api, fetchImpl }: Reach, draftId: string, files: OutgoingReply['files']): Promise<void> {
  try {
    await attach(api, fetchImpl, draftId, files);
    await api(`/me/messages/${draftId}/send`, { method: 'POST', body: '{}' });
  } catch (e) {
    await api(`/me/messages/${draftId}`, { method: 'DELETE' }).catch(() => {});
    throw e;
  }
}

/**
 * The message of the mailbox an email is, by the number Graph gives it. An email we had the mailbox begin is known by its Message-ID
 * alone until an answer comes: Graph numbers a message anew when it files it as sent, and its own copy is not kept twice. It is then
 * asked which message carries that Message-ID. The Message-ID is said after the `?`, which no failure tells.
 */
async function messageOf(api: Api, { providerId: known, messageId }: OutgoingReply['email']): Promise<string> {
  if (!messageId || known !== messageId) return known;
  const filter = encodeURIComponent(`internetMessageId eq '${messageId.replaceAll("'", "''")}'`);
  const found = await api<{ value?: { id: string }[] }>(`/me/messages?$select=id&$top=1&$filter=${filter}`);
  const id = found.value?.[0]?.id;
  if (!id) throw failure('Microsoft Graph has no message for an email we began', { status: 404 });
  return id;
}

/** createReply gives a draft already threaded and quoting the original; we only add our text. The draft has its own Message-ID, not ours. */
async function createDraft(api: Api, { email, to, cc, bcc, html }: OutgoingReply): Promise<GraphMessage> {
  const draft = await api<GraphMessage>(`/me/messages/${await messageOf(api, email)}/createReply`, { method: 'POST', body: '{}' });
  const body = { contentType: 'HTML', content: injectReplyHtml(draft.body?.content, html) };
  await api(`/me/messages/${draft.id}`, { method: 'PATCH', body: JSON.stringify({ toRecipients: toRecipients(to), ccRecipients: toRecipients(cc), bccRecipients: toRecipients(bcc), body }) });
  return draft;
}

async function send(reach: Reach, reply: OutgoingReply): Promise<SentAs> {
  const draft = await createDraft(reach.api, reply);
  await leaveWith(reach, draft.id, reply.files);
  return { messageId: draft.internetMessageId || reply.messageId };
}

/** An email that answers none: a draft of the mailbox, which says the conversation it is and its Message-ID, then sent. */
async function begin(reach: Reach, { subject, to, cc, bcc, html, messageId, files }: OutgoingNewEmail): Promise<SentAs> {
  const message = { subject, body: { contentType: 'HTML', content: html }, toRecipients: toRecipients(to), ccRecipients: toRecipients(cc), bccRecipients: toRecipients(bcc) };
  const draft = await reach.api<GraphMessage>('/me/messages', { method: 'POST', body: JSON.stringify(message) });
  await leaveWith(reach, draft.id, files);
  return { messageId: draft.internetMessageId || messageId, threadId: draft.conversationId || undefined };
}

export function createGraphProvider(_account: Sender, access: HostAccess): MailProvider {
  const api = apiWith(access);
  const reach = { api, fetchImpl: access.fetchImpl ?? fetch };
  return {
    verify: async () => void (await api('/me?$select=id')),
    listFolders: () => listFolders(api),
    reading: (fn) => fn(readerOf(api)),
    send: (reply) => send(reach, reply),
    begin: (email) => begin(reach, email),
    change: (moves) => change(api, moves),
    mark: (marking) => mark(api, marking),
  };
}
