// What moves ask of a mailbox reached by its servers (decision 0098), on one connection: the messages of each thread, found by their
// Message-ID in the folder watched, are flagged \Seen and moved to the folder it archives in; or, found there, moved back to the
// folder watched. A message the folder no longer holds is passed. A moved message has another UID where it lands: it is found there
// by its Message-ID, and said, for saras to know it by it. Deleted, the messages found in either folder are moved to the one the
// mailbox says is its bin (\Trash): nothing is expunged, and where it names none, nothing is done (decision 0099).
import type { ImapFlow } from 'imapflow';
import type { ImapCredentials, MailboxChange, Relocated } from '../../../domain/model/mailbox.ts';
import { withMailbox } from './connection.ts';

/** The messages of the folder selected that carry one of these Message-IDs, by their UID: one SEARCH of their header. */
async function named(client: ImapFlow, messageIds: string[]): Promise<number[]> {
  const each = messageIds.map((id) => ({ header: { 'message-id': id } }));
  return (await client.search(each.length > 1 ? { or: each } : each[0]!, { uid: true })) || [];
}

/** Runs `fn` on the messages of a folder that carry these Message-IDs, if it holds any. */
async function inFolder<T>(client: ImapFlow, folder: string, messageIds: string[], fn: (uids: number[]) => Promise<T>): Promise<T | null> {
  const lock = await client.getMailboxLock(folder);
  try {
    const uids = await named(client, messageIds);
    return uids.length ? await fn(uids) : null;
  } finally {
    lock.release();
  }
}

/** Where these messages are in a folder: their UID there, under the folder's UID validity, as saras numbers an IMAP message. */
const landed = (client: ImapFlow, folder: string, messageIds: string[]): Promise<Relocated[] | null> =>
  inFolder(client, folder, messageIds, async (uids) => {
    const validity = client.mailbox ? String(client.mailbox.uidValidity) : '';
    const found: Relocated[] = [];
    for await (const m of client.fetch(uids, { uid: true, envelope: true }, { uid: true })) {
      if (m.envelope?.messageId) found.push({ messageId: m.envelope.messageId, providerId: `${validity}:${m.uid}`, folder });
    }
    return found;
  });

/** The folder the mailbox says is its bin, if it names one. */
const binOf = async (client: ImapFlow): Promise<string | undefined> => (await client.list()).find((folder) => folder.specialUse === '\\Trash')?.path;

/** Deleted: the messages of the folder watched and of the one it archives in, marked read if asked, moved to the bin; and where they are now. */
async function binOne(client: ImapFlow, { messageIds, read, watched, archiveFolder }: MailboxChange): Promise<Relocated[]> {
  const bin = await binOf(client);
  if (!bin) return [];
  for (const folder of [watched, archiveFolder].filter((name) => name !== null && name !== bin)) {
    await inFolder(client, folder!, messageIds, async (uids) => {
      if (read) await client.messageFlagsAdd(uids, ['\\Seen'], { uid: true });
      await client.messageMove(uids, bin, { uid: true });
    });
  }
  return (await landed(client, bin, messageIds)) ?? [];
}

/** One move: marked read, archived, or put back; and where what it moved is now. */
async function changeOne(client: ImapFlow, asked: MailboxChange): Promise<Relocated[]> {
  const { messageIds, read, archive, back, watched, archiveFolder } = asked;
  if (asked.trash) return binOne(client, asked);
  const archived = archive && archiveFolder;
  const moved = await inFolder(client, watched, messageIds, async (uids) => {
    if (read) await client.messageFlagsAdd(uids, ['\\Seen'], { uid: true });
    if (archived) await client.messageMove(uids, archiveFolder, { uid: true });
    return Boolean(archived);
  });
  if (moved) return (await landed(client, archiveFolder!, messageIds)) ?? [];
  if (!back || !archiveFolder) return [];
  const backed = await inFolder(client, archiveFolder, messageIds, (uids) => client.messageMove(uids, watched, { uid: true }));
  return backed ? ((await landed(client, watched, messageIds)) ?? []) : [];
}

export const change = (cfg: ImapCredentials, moves: MailboxChange[]): Promise<Relocated[]> =>
  withMailbox(cfg, async (client) => {
    const relocated: Relocated[] = [];
    for (const move of moves) relocated.push(...(await changeOne(client, move)));
    return relocated;
  });
