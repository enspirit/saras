// ListMailFolders — observation: the folders of a mailbox, asked of the mailbox itself, for the
// member to choose the one to watch.
//
//   ReqPre   the member may use the mailbox
//            the mailbox answers
import { errorMessage } from '../../tooling/errors.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import { mailboxFor } from '../state/mailboxes.ts';
import type { AccountRow, MailFolder } from '../model/mailbox.ts';
import type { Actor, Untransacted } from '../world.ts';

/** The folders the mailbox says it has: what ChooseWatchedFolder checks the folder chosen against. */
export async function foldersOf({ mail }: Pick<Untransacted, 'mail'>, mailbox: AccountRow): Promise<MailFolder[]> {
  try {
    return await mail.providerFor(mailbox).listFolders();
  } catch (e) {
    throw new Refusal('upstream', 'mailboxes.foldersFailed', { detail: errorMessage(e) });
  }
}

export const listMailFolders = operation({
  name: 'ListMailFolders',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, mailboxId: unknown): Promise<MailFolder[]> => foldersOf(world, await world.db.transaction((tx) => mailboxFor(tx, actor, mailboxId))),
});
