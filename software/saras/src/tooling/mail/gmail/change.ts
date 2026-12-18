// What saras asks of a Gmail mailbox (decisions 0098, 0100), through its REST API, once the member granted saras to change it (gmail.modify): a
// folder is a label there, so a message is marked read by taking off UNREAD, archived by taking off the label of the folder watched,
// put back by giving it that label again, and deleted by giving it TRASH, Gmail's bin (decision 0099). Gmail keeps the number it gave
// a message whatever labels it has, so the messages of a thread are asked by the numbers saras keeps them by, and not searched for
// by their Message-ID, which Gmail's search did not always find (decision 0111); then changed in one call. A message no longer
// there is passed; none is said relocated.
import type { MailboxChange, Relocated } from '../../../domain/model/mailbox.ts';
import type { Api } from '../gmail.ts';

/** Gmail's numbers of these messages that the mailbox still holds, each once: one light call for each, a message gone answering 404. */
async function stillThere(api: Api, providerIds: string[]): Promise<string[]> {
  const found: string[] = [];
  for (const id of new Set(providerIds)) {
    const there = await api(`/messages/${encodeURIComponent(id)}?format=minimal`).then(() => true, (e: { status?: number }) => (e?.status === 404 ? false : Promise.reject(e)));
    if (there) found.push(id);
  }
  return found;
}

/** Pure. The labels the move takes off and gives. */
export const labelsOf = ({ read, archive, back, trash, watched }: MailboxChange): { removeLabelIds: string[]; addLabelIds: string[] } => ({
  removeLabelIds: [...(read ? ['UNREAD'] : []), ...(archive || trash ? [watched] : [])],
  addLabelIds: [...(back ? [watched] : []), ...(trash ? ['TRASH'] : [])],
});

async function changeOne(api: Api, asked: MailboxChange): Promise<void> {
  const labels = labelsOf(asked);
  if (!labels.removeLabelIds.length && !labels.addLabelIds.length) return;
  const ids = await stillThere(api, asked.providerIds);
  if (ids.length) await api('/messages/batchModify', { method: 'POST', body: JSON.stringify({ ids, ...labels }) });
}

export async function change(api: Api, moves: MailboxChange[]): Promise<Relocated[]> {
  for (const move of moves) await changeOne(api, move);
  return [];
}
