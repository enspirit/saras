// What a mailbox reached by its servers sent: the folder it keeps it in (its special use says
// which), and what says the thread of a message there, read before the message is.
import type { FetchMessageObject, ImapFlow } from 'imapflow';
import type { ThreadHeaders } from '../../../domain/model/email.ts';

/** The folder the mailbox keeps what it sent in, when it says which. */
export const sentFolderOf = async (client: ImapFlow): Promise<string | undefined> => (await client.list()).find((box) => box.specialUse === '\\Sent')?.path;

/** The Message-IDs of the References header, from the header lines a server gives: unfolded, on one line. */
const referencesIn = (headers: Buffer | undefined): string =>
  String(headers ?? '').replace(/\r?\n[ \t]+/g, ' ').match(/^references:(.*)$/im)?.[1].trim() ?? '';

/** What says the thread of a message, from its envelope and its References: enough to tell whether it is wanted. */
export const headersOf = (validity: string, msg: FetchMessageObject): ThreadHeaders => ({
  providerId: `${validity}:${msg.uid}`,
  messageId: msg.envelope?.messageId || null,
  threadId: null,
  refs: referencesIn(msg.headers),
  inReplyTo: msg.envelope?.inReplyTo || '',
});
