// What saras asks of a Gmail mailbox (decisions 0098, 0100), through its REST API, once the member granted saras to change it (gmail.modify): a
// folder is a label there, so a message is marked read by taking off UNREAD, archived by taking off the label of the folder watched,
// put back by giving it that label again, and deleted by giving it TRASH, Gmail's bin (decision 0099). The messages of a thread are found by their Message-ID, wherever they are filed, in one
// list; then changed in one call. A message no longer there is passed; one that moves keeps its number, so none is said relocated.
import type { MailboxChange, Relocated } from '../../../domain/model/mailbox.ts';
import type { Api } from '../gmail.ts';

/** How many messages one list says at most: more than a thread holds. */
const AT_MOST = 100;

/** Gmail's identifiers of the messages that carry these Message-IDs. Gmail's search names one without its angle brackets. The
 * Message-IDs are said after the `?`, which no failure tells. */
async function carrying(api: Api, messageIds: string[]): Promise<string[]> {
  const named = messageIds.map((id) => `rfc822msgid:${id.replace(/[\s{}()"<>]/g, '')}`).join(' ');
  const q = encodeURIComponent(`{${named}}`);
  return ((await api<{ messages?: { id: string }[] }>(`/messages?maxResults=${AT_MOST}&q=${q}`)).messages ?? []).map((m) => m.id);
}

/** Pure. The labels the move takes off and gives. */
export const labelsOf = ({ read, archive, back, trash, watched }: MailboxChange): { removeLabelIds: string[]; addLabelIds: string[] } => ({
  removeLabelIds: [...(read ? ['UNREAD'] : []), ...(archive || trash ? [watched] : [])],
  addLabelIds: [...(back ? [watched] : []), ...(trash ? ['TRASH'] : [])],
});

async function changeOne(api: Api, asked: MailboxChange): Promise<void> {
  const labels = labelsOf(asked);
  if (!labels.removeLabelIds.length && !labels.addLabelIds.length) return;
  const ids = await carrying(api, asked.messageIds);
  if (ids.length) await api('/messages/batchModify', { method: 'POST', body: JSON.stringify({ ids, ...labels }) });
}

export async function change(api: Api, moves: MailboxChange[]): Promise<Relocated[]> {
  for (const move of moves) await changeOne(api, move);
  return [];
}
