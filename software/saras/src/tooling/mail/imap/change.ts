// What saras asks of a mailbox reached by its servers (decisions 0098, 0100), on one connection: the messages of each thread, found by their
// Message-ID in the folder watched, are moved to the folder it archives in; or, found there, moved back to the
// folder watched. A member reading a thread has them flagged \Seen, or the flag taken off, in either folder (decision 0112). A message the folder no longer holds is passed. A moved message has another UID where it lands: it is found there
// by its Message-ID, and said, for saras to know it by it. A move or a flag the server refuses fails: nothing is said done that
// is not; and nothing is changed where the folder it archives in is gone, which is said by its code. Deleted, the messages found in either folder are moved to the one the
// mailbox says is its bin (\Trash): nothing is expunged, and where it names none, nothing is done (decision 0099).
import type { ImapFlow } from 'imapflow';
import { ARCHIVE_FOLDER_GONE } from '../../../domain/model/mailbox.ts';
import type { ImapCredentials, MailboxChange, MailboxMarking, Relocated } from '../../../domain/model/mailbox.ts';
import { failure } from '../../errors.ts';
import { withMailbox } from './connection.ts';

/** Moves messages, or fails: the library answers false where the server refused, and what is not moved is not said moved. */
async function move(client: ImapFlow, uids: number[], to: string): Promise<void> {
  if (!(await client.messageMove(uids, to, { uid: true }))) throw failure('the mailbox refused to move messages', { code: 'MOVE_REFUSED' });
}

/** Marks messages read, or unread, or fails, as `move` does. */
async function seen(client: ImapFlow, uids: number[], read: boolean): Promise<void> {
  const done = read ? await client.messageFlagsAdd(uids, ['\\Seen'], { uid: true }) : await client.messageFlagsRemove(uids, ['\\Seen'], { uid: true });
  if (!done) throw failure('the mailbox refused to flag messages', { code: 'FLAG_REFUSED' });
}

/** Fails, before anything is changed, where a folder the moves archive in is gone. */
async function archivesThere(client: ImapFlow, moves: MailboxChange[]): Promise<void> {
  const named = new Set(moves.flatMap((asked) => asked.archiveFolder ?? []));
  if (!named.size) return;
  const paths = new Set((await client.list()).map((folder) => folder.path));
  if ([...named].some((folder) => !paths.has(folder))) throw failure('the folder the mailbox archives in is gone', { code: ARCHIVE_FOLDER_GONE });
}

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

/** Deleted: the messages of the folder watched and of the one it archives in, moved to the bin; and where they are now. */
async function binOne(client: ImapFlow, { messageIds, watched, archiveFolder }: MailboxChange): Promise<Relocated[]> {
  const bin = await binOf(client);
  if (!bin) return [];
  for (const folder of [watched, archiveFolder].filter((name) => name !== null && name !== bin)) await inFolder(client, folder!, messageIds, (uids) => move(client, uids, bin));
  return (await landed(client, bin, messageIds)) ?? [];
}

/** One change: archived, or put back; and where what it moved is now. */
async function changeOne(client: ImapFlow, asked: MailboxChange): Promise<Relocated[]> {
  const { messageIds, archive, back, watched, archiveFolder } = asked;
  if (asked.trash) return binOne(client, asked);
  if (!archiveFolder || (!archive && !back)) return [];
  const [from, to] = archive ? [watched, archiveFolder] : [archiveFolder, watched];
  const moved = await inFolder(client, from, messageIds, async (uids) => (await move(client, uids, to), true));
  return moved ? ((await landed(client, to, messageIds)) ?? []) : [];
}

export const change = (cfg: ImapCredentials, moves: MailboxChange[]): Promise<Relocated[]> =>
  withMailbox(cfg, async (client) => {
    const relocated: Relocated[] = [];
    await archivesThere(client, moves);
    for (const asked of moves) relocated.push(...(await changeOne(client, asked)));
    return relocated;
  });

/** The messages of a thread marked read, or unread, in the folder watched and in the one it archives in, where they are. */
export const mark = (cfg: ImapCredentials, { messageIds, read, watched, archiveFolder }: MailboxMarking): Promise<void> =>
  withMailbox(cfg, async (client) => {
    for (const folder of [watched, archiveFolder].filter((name): name is string => name !== null)) await inFolder(client, folder, messageIds, (uids) => seen(client, uids, read));
  });
