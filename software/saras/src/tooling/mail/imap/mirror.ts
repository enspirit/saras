// What a move asks of a mailbox reached by its servers (decision 0091): its messages, found by their Message-ID in the folder
// watched, are flagged \Seen and moved to the folder it archives in; or, found there, moved back to the folder watched. A message
// the folder no longer holds is passed.
import type { ImapFlow } from 'imapflow';
import type { ImapCredentials, Mirrored } from '../../../domain/model/mailbox.ts';
import { withMailbox } from './connection.ts';

/** The messages of the folder selected that carry one of these Message-IDs, by their UID: one SEARCH of their header. */
async function named(client: ImapFlow, messageIds: string[]): Promise<number[]> {
  const each = messageIds.map((id) => ({ header: { 'message-id': id } }));
  return (await client.search(each.length > 1 ? { or: each } : each[0]!, { uid: true })) || [];
}

/** Runs `fn` on the messages of a folder that carry these Message-IDs, if it holds any. */
async function inFolder(client: ImapFlow, folder: string, messageIds: string[], fn: (uids: number[]) => Promise<unknown>): Promise<void> {
  const lock = await client.getMailboxLock(folder);
  try {
    const uids = await named(client, messageIds);
    if (uids.length) await fn(uids);
  } finally {
    lock.release();
  }
}

/** Marked read, archived, or put back, on one connection. */
export const mirror = (cfg: ImapCredentials, { messageIds, read, archive, back, watched, archiveFolder }: Mirrored): Promise<void> =>
  withMailbox(cfg, async (client) => {
    const archived = archive && archiveFolder;
    if (read || archived) {
      await inFolder(client, watched, messageIds, async (uids) => {
        if (read) await client.messageFlagsAdd(uids, ['\\Seen'], { uid: true });
        if (archived) await client.messageMove(uids, archiveFolder, { uid: true });
      });
    }
    if (back && archiveFolder) await inFolder(client, archiveFolder, messageIds, (uids) => client.messageMove(uids, watched, { uid: true }));
  });
