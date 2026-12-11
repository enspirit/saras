// AttachFileToReply — a member attaches a file to the reply they write to an email: it waits in
// saras, whole, until the reply left or what waits for the email is discarded (decision 0073).
// Nothing reaches the mailbox, and nothing of the file is ever sent to the AI.
import type { FileToSend } from '../../../shared/file-to-send.ts';
import { replyableFrom } from '../../../shared/workflow.ts';
import { fileToKeep } from '../emails/computations/files.ts';
import { emailFor } from '../emails/state/emails.ts';
import { filesToSend, keepFile } from '../emails/state/files-to-send.ts';
import { isLeaving } from '../emails/state/leaving-replies.ts';
import type { FileGiven } from '../model/file-to-send.ts';
import { operation } from '../operation.ts';
import { accepted, Refusal } from '../refusal.ts';
import type { Actor } from '../world.ts';

export const attachFileToReply = operation({
  name: 'AttachFileToReply',
  call: async ({ db }, actor: Actor, emailId: unknown, given: FileGiven): Promise<FileToSend> => {
    const row = await emailFor(db, actor, emailId);
    if (!replyableFrom(row.status)) throw new Refusal('conflict', 'emails.notReplyable');
    if (await isLeaving(db, row.id)) throw new Refusal('conflict', 'reply.leaving');
    const holder = { email: row.id };
    return keepFile(db, holder, accepted(fileToKeep(given, await filesToSend(db, holder))));
  },
});
