// ChooseMailboxMirror — the one who manages a mailbox turns its switches on or off (decision 0091): mark read what leaves the
// source step, archive what reaches a done or a sink step, put back what comes back from one. An IMAP mailbox that archives names
// the folder it archives in, which the mailbox is asked for. What was moved before is not handed over: only what moves next.
import type { MailboxMirror } from '../../../shared/mailbox.ts';
import { clipped } from '../given.ts';
import { folderAmong, mayManage } from './computations/mailboxes.ts';
import { archiveAway, mayChange, mayMirror, namesArchiveFolder, switchesGiven } from './computations/mirror-switches.ts';
import type { MirrorGiven, Switches } from './computations/mirror-switches.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { keepMirror, mailboxFor } from './state/mailboxes.ts';
import type { AccountRow } from '../model/mailbox.ts';
import type { Actor, Untransacted } from '../world.ts';
import { foldersOf } from './list-mail-folders.ts';

/** The folder an IMAP mailbox archives in, one of its own and not the one watched; none for the others, or when nothing is archived. */
async function archiveFolderOf(world: Untransacted, mailbox: AccountRow, switches: Switches, given: unknown): Promise<string | null> {
  if (!namesArchiveFolder(mailbox.kind, switches)) return null;
  const folder = accepted(folderAmong(await foldersOf(world, mailbox), clipped(given, 1000)));
  return accepted(archiveAway(folder.id, mailbox.folder));
}

export const chooseMailboxMirror = operation({
  name: 'ChooseMailboxMirror',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, mailboxId: unknown, given: MirrorGiven): Promise<MailboxMirror> => {
    const mailbox = await world.db.transaction((tx) => mailboxFor(tx, actor, mailboxId));
    accepted(mayManage(actor, mailbox));
    const switches = switchesGiven(given ?? {});
    accepted(mayMirror(mayChange(mailbox), switches));
    const mirror = { ...switches, archiveFolder: await archiveFolderOf(world, mailbox, switches, given?.archiveFolder) };
    await world.db.transaction((tx) => keepMirror(tx, mailbox.id, mirror));
    return mirror;
  },
});
