// A file attached to an email of a mailbox at Google: the message is read again, its file found at its
// place among the parts that carry a name, and its content asked for by its identifier when the
// message does not carry it, as Gmail does for all but the smallest. Nothing of it is kept.
import type { Email } from '../../../domain/model/email.ts';
import type { AttachedFile } from '../../../domain/model/mailbox.ts';
import type { Api } from '../gmail.ts';
import { fileParts, typeOf } from './message.ts';
import type { GmailMessage } from './message.ts';

/** Null when what Gmail answers is a refusal of this status: the message is gone. */
const goneOn404 = <T>(asked: Promise<T>): Promise<T | null> => asked.catch((e: { status?: number }) => (e?.status === 404 ? null : Promise.reject(e)));

/** Null when the message is gone or has no such file. */
export async function attachment(api: Api, { providerId }: Pick<Email, 'providerId'>, index: number): Promise<AttachedFile | null> {
  const id = encodeURIComponent(providerId);
  const message = await goneOn404(api<GmailMessage>(`/messages/${id}?format=full`));
  const part = fileParts(message?.payload)[index];
  if (!part) return null;
  const asked = part.body?.attachmentId;
  const data = asked ? (await goneOn404(api<{ data?: string }>(`/messages/${id}/attachments/${encodeURIComponent(asked)}`)))?.data : part.body?.data;
  if (data === undefined) return null;
  return { name: part.filename || '', type: typeOf(part), content: Buffer.from(data, 'base64url') };
}
