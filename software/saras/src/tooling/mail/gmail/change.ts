// What saras asks of a Gmail mailbox (decisions 0098, 0100), through its REST API, once the member granted saras to change it (gmail.modify): a
// folder is a label there, so a message is marked read by taking off UNREAD, archived by taking off the label of the folder watched,
// put back by giving it that label again, and deleted by giving it TRASH, Gmail's bin (decision 0099). The messages of a thread are found by their Message-ID, wherever they are filed, one
// list for each: Gmail is not trusted to answer several in one search, which left the emails of a conversation unread when only a
// single email was marked; then changed in one call. A message no longer there is passed; one that moves keeps its number, so none is said relocated.
import type { MailboxChange, Relocated } from '../../../domain/model/mailbox.ts';
import type { Api } from '../gmail.ts';

/** How many messages one list says at most: the copies of one message a mailbox holds. */
const AT_MOST = 10;

/** Pure. What Gmail's search is asked of a Message-ID: the term that names it, without its angle brackets; none, of one that says nothing. */
export const searchOf = (messageId: string): string | null => {
  const bare = messageId.replace(/[\s{}()"<>]/g, '');
  return bare ? `rfc822msgid:${bare}` : null;
};

/** Gmail's identifiers of the messages that carry these Message-IDs, each once: one list for each, which a search of several does
 * not answer as surely. The Message-IDs are said after the `?`, which no failure tells. */
async function carrying(api: Api, messageIds: string[]): Promise<string[]> {
  const found = new Set<string>();
  for (const q of messageIds.flatMap((id) => searchOf(id) ?? [])) {
    for (const m of (await api<{ messages?: { id: string }[] }>(`/messages?maxResults=${AT_MOST}&q=${encodeURIComponent(q)}`)).messages ?? []) found.add(m.id);
  }
  return [...found];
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
