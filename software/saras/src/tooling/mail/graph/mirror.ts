// What a move asks of an Outlook mailbox (decision 0091), through Microsoft Graph: its messages, found by their Message-ID in the
// folder watched, are marked read and moved to the mailbox's own Archive folder; or, found there, moved back to the folder watched.
// Graph numbers a message anew when it moves it: it is found by its Message-ID each time. A message no longer there is passed.
import type { Mirrored } from '../../../domain/model/mailbox.ts';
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

const moved = (api: Api, id: string, destinationId: string): Promise<unknown> => api(`/me/messages/${id}/move`, { method: 'POST', body: JSON.stringify({ destinationId }) });

/** What the move asks, of one message of the thread. */
async function mirrorOne(api: Api, messageId: string, { read, archive, back }: Mirrored, folders: { watched: string; archive: string }): Promise<void> {
  for (const found of await carrying(api, messageId)) {
    if (found.parentFolderId === folders.watched) {
      if (read) await api(`/me/messages/${found.id}`, { method: 'PATCH', body: JSON.stringify({ isRead: true }) });
      if (archive) await moved(api, found.id, folders.archive);
    } else if (back && found.parentFolderId === folders.archive) await moved(api, found.id, folders.watched);
  }
}

export async function mirror(api: Api, asked: Mirrored): Promise<void> {
  const folders = { watched: await folderId(api, asked.watched), archive: await folderId(api, 'archive') };
  for (const messageId of asked.messageIds) await mirrorOne(api, messageId, asked, folders);
}
