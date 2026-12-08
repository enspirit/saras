// What a mailbox reached by its servers sent: the messages of the folder it keeps them in (its
// special use says which), read in full only where saras wants them.
import type { FetchMessageObject, ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import type { IncomingEmail, ThreadHeaders } from '../../../domain/model/email.ts';
import type { ImapCredentials, SentEmails, SentQuery } from '../../../domain/model/mailbox.ts';
import { withFolder, withMailbox } from './connection.ts';
import { parsedToEmail } from './message.ts';

/** The folder the mailbox keeps what it sent in, when it says which. */
export const sentFolderOf = async (client: ImapFlow): Promise<string | undefined> => (await client.list()).find((box) => box.specialUse === '\\Sent')?.path;

/** The Message-IDs of the References header, from the header lines a server gives: unfolded, on one line. */
const referencesIn = (headers: Buffer | undefined): string =>
  String(headers ?? '').replace(/\r?\n[ \t]+/g, ' ').match(/^references:(.*)$/im)?.[1].trim() ?? '';

/** What says the thread of a message, from its envelope and its References: enough to tell whether it is wanted. */
const headersOf = (validity: string, msg: FetchMessageObject): ThreadHeaders => ({
  providerId: `${validity}:${msg.uid}`,
  messageId: msg.envelope?.messageId || null,
  threadId: null,
  refs: referencesIn(msg.headers),
  inReplyTo: msg.envelope?.inReplyTo || '',
});

/** The messages of the folder sent since a date that are not kept yet and are wanted, the most recent of them up to the limit. */
async function wantedIn(client: ImapFlow, validity: string, { since, limit, known, wanted }: SentQuery): Promise<number[]> {
  const uids = ((await client.search({ since }, { uid: true })) || []).filter((uid) => !known.has(`${validity}:${uid}`));
  if (!uids.length) return [];
  const found: number[] = [];
  for await (const msg of client.fetch(uids, { uid: true, envelope: true, headers: ['references'] }, { uid: true })) {
    if (wanted(headersOf(validity, msg))) found.push(msg.uid);
  }
  return found.slice(-limit);
}

async function readIn(cfg: ImapCredentials, folder: string, query: SentQuery): Promise<IncomingEmail[]> {
  return withFolder(cfg, folder, async (client, validity) => {
    const uids = await wantedIn(client, validity, query);
    const out: IncomingEmail[] = [];
    if (!uids.length) return out;
    for await (const msg of client.fetch(uids, { uid: true, source: true }, { uid: true })) {
      if (msg.source) out.push(parsedToEmail(await simpleParser(msg.source), `${validity}:${msg.uid}`));
    }
    return out;
  });
}

export async function listSent(cfg: ImapCredentials, query: SentQuery): Promise<SentEmails> {
  const folder = await withMailbox(cfg, sentFolderOf);
  if (!folder || folder === query.watched) return { folder: folder ?? '', emails: [] };
  return { folder, emails: await readIn(cfg, folder, query) };
}
