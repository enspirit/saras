// ChooseArchiveFolder — the one who manages a mailbox reached by its servers names the folder it archives in, one of its own, which
// the mailbox is asked for, and not the one watched; or none any more. What saras archives there, or puts back, moves to and from
// that folder (decisions 0098, 0100); until one is named, it archives nothing there. Named, the threads of the mailbox are to tell it
// what the cases want.
import { clipped } from '../given.ts';
import { folderAmong, mayManage } from './computations/mailboxes.ts';
import { archiveAway, namesArchiveFolder } from './computations/changing.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { keepArchiveFolder, mailboxFor } from './state/mailboxes.ts';
import { tellMailbox } from '../emails/state/told.ts';
import type { AccountRow } from '../model/mailbox.ts';
import type { Actor, Untransacted } from '../world.ts';
import { foldersOf } from './list-mail-folders.ts';

/** The folder named, one of the mailbox's own and not the one watched; none, when none is named. */
async function folderNamed(world: Untransacted, mailbox: AccountRow, given: unknown): Promise<string | null> {
  if (given === null || given === undefined || given === '') return null;
  const folder = accepted(folderAmong(await foldersOf(world, mailbox), clipped(given, 1000)));
  return accepted(archiveAway(folder.id, mailbox.folder));
}

export const chooseArchiveFolder = operation({
  name: 'ChooseArchiveFolder',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, mailboxId: unknown, given: { folder?: unknown }): Promise<{ archiveFolder: string | null }> => {
    const mailbox = await world.db.transaction((tx) => mailboxFor(tx, actor, mailboxId));
    accepted(mayManage(actor, mailbox));
    accepted(namesArchiveFolder(mailbox.kind));
    const archiveFolder = await folderNamed(world, mailbox, given?.folder);
    await world.db.transaction(async (tx) => (await keepArchiveFolder(tx, mailbox.id, archiveFolder), tellMailbox(tx, mailbox.id)));
    return { archiveFolder };
  },
});
