// ChooseWatchedFolder — the one who manages a mailbox chooses the one folder saras watches, and
// what is fetched from it: how far back, and whether only what is unread.
// The mailbox is left with no last fetch: that is what has the software fetch it (FetchMailbox). It is not the folder the mailbox
// archives in, where archiving would move nothing (decision 0091).
import { clipped } from '../given.ts';
import { folderAmong, mayManage, whatIsFetchedGiven } from './computations/mailboxes.ts';
import { archiveAway } from './computations/mirror-switches.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { mailboxFor, watchFolder } from './state/mailboxes.ts';
import type { MailFolder } from '../model/mailbox.ts';
import type { Actor } from '../world.ts';
import { foldersOf } from './list-mail-folders.ts';

export const chooseWatchedFolder = operation({
  name: 'ChooseWatchedFolder',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, mailboxId: unknown, given: { folder?: unknown; days?: unknown; unreadOnly?: unknown }): Promise<MailFolder> => {
    const mailbox = await world.db.transaction((tx) => mailboxFor(tx, actor, mailboxId));
    accepted(mayManage(actor, mailbox));
    const folder = accepted(folderAmong(await foldersOf(world, mailbox), clipped(given.folder, 1000)));
    if (mailbox.archive_folder) accepted(archiveAway(mailbox.archive_folder, folder.id));
    // Fetched at once only once it watches the folder: the fetch reads the mailbox as it then is.
    world.fetching.atOnce(await world.db.transaction((tx) => watchFolder(tx, mailbox.id, folder, whatIsFetchedGiven(given))));
    return folder;
  },
});
