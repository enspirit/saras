// AttachFileToNewEmail — a member attaches a file to the new email they write: it waits in saras,
// whole and theirs alone, until the email left or was discarded (decision 0073). Nothing reaches
// the mailbox.
import type { FileToSend } from '../../../shared/file-to-send.ts';
import { fileToKeep } from '../emails/computations/files.ts';
import { filesToSend, keepFile } from '../emails/state/files-to-send.ts';
import type { FileGiven } from '../model/file-to-send.ts';
import { operation } from '../operation.ts';
import { accepted, Refusal } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { filesOf } from './given.ts';
import { newEmailOf } from './state/new-emails.ts';

export const attachFileToNewEmail = operation({
  name: 'AttachFileToNewEmail',
  call: async ({ db }, actor: Actor, given: FileGiven): Promise<FileToSend> => {
    if ((await newEmailOf(db, actor))?.mode === 'leaving') throw new Refusal('conflict', 'newEmail.leaving');
    const holder = filesOf(actor);
    return keepFile(db, holder, accepted(fileToKeep(given, await filesToSend(db, holder))));
  },
});
