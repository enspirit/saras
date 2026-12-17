// Files of an email of a mailbox at Google: the message is read again, each file found at its place
// among the parts that carry a name, or by its Content-ID, and its content asked for by its
// identifier when the message does not carry it, as Gmail does for all but the smallest. Nothing
// of it is kept.
import type { Email } from '../../../domain/model/email.ts';
import type { AttachedFile, FileWanted } from '../../../domain/model/mailbox.ts';
import type { Api } from '../gmail.ts';
import { picked } from '../picked.ts';
import { everyPart, fileParts, typeOf } from './message.ts';
import type { GmailMessage, GmailPart } from './message.ts';

/** Null when what Gmail answers is a refusal of this status: the message is gone. */
const goneOn404 = <T>(asked: Promise<T>): Promise<T | null> => asked.catch((e: { status?: number }) => (e?.status === 404 ? null : Promise.reject(e)));

const contentIdOf = (part: GmailPart): string | undefined => part.headers?.find((h) => h.name.toLowerCase() === 'content-id')?.value;

/** The content of a part, from the message or asked for apart; null when there is none. */
async function contentOf(api: Api, id: string, part: GmailPart): Promise<AttachedFile | null> {
  const apart = part.body?.attachmentId;
  const data = apart ? (await goneOn404(api<{ data?: string }>(`/messages/${id}/attachments/${encodeURIComponent(apart)}`)))?.data : part.body?.data;
  return data === undefined ? null : { name: part.filename || '', type: typeOf(part), content: Buffer.from(data, 'base64url') };
}

/** Null for each when the message is gone; null for one it does not have. */
export async function files(api: Api, { providerId }: Pick<Email, 'providerId'>, wanted: FileWanted[]): Promise<(AttachedFile | null)[]> {
  const id = encodeURIComponent(providerId);
  const message = await goneOn404(api<GmailMessage>(`/messages/${id}?format=full`));
  // A file the HTML shows may carry no name: it is looked for among every part.
  const [named, every] = [fileParts(message?.payload), everyPart(message?.payload)];
  return Promise.all(wanted.map((one) => picked('place' in one ? named : every, contentIdOf, one)).map((part) => (part ? contentOf(api, id, part) : null)));
}
