// What saras asks of an Outlook mailbox (decisions 0098, 0100), through Microsoft Graph: the messages of each thread, found by their
// Message-ID in the folder watched, are moved to the mailbox's own Archive folder; or, found there, moved back to the
// folder watched. Graph numbers a message anew when it moves it: it is found by its Message-ID each time, and the number it gives
// the message it moved is said, for saras to know it by it. A message no longer there is passed. Deleted, a message found in either
// is moved to the mailbox's own Deleted Items (decision 0099). A member reading a thread has its messages marked read, or unread
// again, wherever they are (decision 0112).

/** Graph's name of the folder deleted messages are kept in. */
const BIN = 'deleteditems';
import type { MailboxChange, MailboxMarking, Relocated } from '../../../domain/model/mailbox.ts';
import type { Api } from '../graph.ts';

interface Found {
  id: string;
  parentFolderId: string;
}

/** The messages that carry this Message-ID, wherever they are filed. The Message-ID is said after the `?`, which no failure tells. */
async function carrying(api: Api, messageId: string): Promise<Found[]> {
  const filter = encodeURIComponent(`internetMessageId eq '${messageId.replaceAll("'", "''")}'`);
  return (await api<{ value?: Found[] }>(`/me/messages?$select=id,parentFolderId&$top=10&$filter=${filter}`)).value ?? [];
}

/** A folder by its well-known name or its number, as Graph numbers it. */
const folderId = async (api: Api, folder: string): Promise<string> => (await api<{ id: string }>(`/me/mailFolders/${encodeURIComponent(folder)}?$select=id`)).id;

/** Moves a message, and says where it is now, under the name saras gives that folder. */
const moved = async (api: Api, messageId: string, id: string, destinationId: string, folder: string): Promise<Relocated> => {
  const landed = await api<{ id: string }>(`/me/messages/${id}/move`, { method: 'POST', body: JSON.stringify({ destinationId }) });
  return { messageId, providerId: landed.id, folder };
};

interface Folders {
  watched: string;
  archive: string;
  /** Asked only where something is deleted. */
  bin: string | null;
}

/** What the move asks, of one message of the thread. */
async function changeOne(api: Api, messageId: string, { archive, back, trash, watched }: MailboxChange, folders: Folders): Promise<Relocated[]> {
  const relocated: Relocated[] = [];
  for (const found of await carrying(api, messageId)) {
    if (trash && folders.bin && [folders.watched, folders.archive].includes(found.parentFolderId)) relocated.push(await moved(api, messageId, found.id, folders.bin, BIN));
    else if (found.parentFolderId === folders.watched && archive) relocated.push(await moved(api, messageId, found.id, folders.archive, 'archive'));
    else if (back && found.parentFolderId === folders.archive) relocated.push(await moved(api, messageId, found.id, folders.watched, watched));
  }
  return relocated;
}

export async function change(api: Api, moves: MailboxChange[]): Promise<Relocated[]> {
  const relocated: Relocated[] = [];
  const known = new Map<string, Folders>();
  for (const move of moves) {
    const folders = known.get(move.watched) ?? { watched: await folderId(api, move.watched), archive: await folderId(api, 'archive'), bin: null };
    if (move.trash) folders.bin ??= await folderId(api, BIN);
    known.set(move.watched, folders);
    for (const messageId of move.messageIds) relocated.push(...(await changeOne(api, messageId, move, folders)));
  }
  return relocated;
}

/** Each message of the thread, wherever it is filed, marked read or unread. */
export async function mark(api: Api, { messageIds, read }: MailboxMarking): Promise<void> {
  for (const messageId of messageIds) {
    for (const found of await carrying(api, messageId)) await api(`/me/messages/${found.id}`, { method: 'PATCH', body: JSON.stringify({ isRead: read }) });
  }
}
