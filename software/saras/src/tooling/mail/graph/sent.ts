// What a mailbox reached through Microsoft Graph sent: the messages of its Sent Items, listed by
// what says their thread, and read in full only where saras wants them.
import type { IncomingEmail } from '../../../domain/model/email.ts';
import type { SentEmails, SentQuery } from '../../../domain/model/mailbox.ts';
import type { Api } from '../graph.ts';
import { graphToEmail } from './message.ts';
import type { GraphMessage } from './message.ts';

/** What is read of a message. */
export const SELECTED = 'id,internetMessageId,conversationId,subject,from,replyTo,toRecipients,ccRecipients,bccRecipients,receivedDateTime,body,internetMessageHeaders';

/** The folder is addressed by its well-known name, which stays valid whatever its id. */
const SENT = '/me/mailFolders/sentitems';

const whole = (api: Api, id: string): Promise<GraphMessage> =>
  api<GraphMessage>(`/me/messages/${id}?$select=${SELECTED}&$expand=attachments($select=name,contentType,size)`, {}, { prefer: 'outlook.body-content-type="text"' });

/** Only the most recent messages are looked at, as many as the limit. */
export async function listSent(api: Api, { watched, since, limit, known, wanted }: SentQuery): Promise<SentEmails> {
  const folder = (await api<{ id: string }>(`${SENT}?$select=id`)).id;
  if (watched === folder) return { folder, emails: [] };
  const params = new URLSearchParams({ $filter: `receivedDateTime ge ${since.toISOString()}`, $orderby: 'receivedDateTime desc', $top: String(limit), $select: 'id,internetMessageId,conversationId' });
  const page = await api<{ value?: GraphMessage[] }>(`${SENT}/messages?${params}`);
  const fresh = (page.value || []).filter((m) => !known.has(m.id) && wanted({ providerId: m.id, messageId: m.internetMessageId || null, threadId: m.conversationId || null, refs: '', inReplyTo: '' }));
  const emails: IncomingEmail[] = [];
  for (const { id } of fresh) emails.push(graphToEmail(await whole(api, id)));
  return { folder, emails };
}
