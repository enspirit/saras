// AttachFileToReply — a member attaches a file to the reply they write to an email: it waits in
// saras, whole, until the reply left or what waits for the email is discarded (decision 0073).
// It is held by the draft of the reply: with none yet, one is kept for it, with nothing written, addressed as a
// reply is. Nothing reaches the mailbox, and nothing of the file is ever sent to the AI.
import type { FileToSend } from '../../../shared/file-to-send.ts';
import { replyableFrom } from '../../../shared/workflow.ts';
import { rowToEmail } from '../emails/computations/emails.ts';
import { fileToKeep } from '../emails/computations/files.ts';
import { emailFor } from '../emails/state/emails.ts';
import type { OwnedEmailRow } from '../emails/state/emails.ts';
import { filesToSend, keepFile } from '../emails/state/files-to-send.ts';
import { waitingHeld } from '../emails/state/leaving-replies.ts';
import { recordReply, whatWaits } from '../emails/state/proposals.ts';
import type { Sql } from '../../tooling/db.ts';
import type { FileGiven } from '../model/file-to-send.ts';
import { operation } from '../operation.ts';
import { accepted, Refusal } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { handOverRecord } from './computations/replying.ts';
import { replyRecipients } from './computations/reply.ts';

/** The draft the file is attached to: the one the email has, else one kept now with nothing written, to whom a reply goes. */
async function draftOf(db: Sql, row: OwnedEmailRow, memberId: number, waits: number | undefined): Promise<number> {
  if (waits) return waits;
  const { to, cc } = replyRecipients({ ...rowToEmail(row), side: row.side }, row.account_email);
  await recordReply(db, { emailId: row.id, memberId, mode: 'draft', to, cc, bcc: [], html: '', ...handOverRecord('', undefined) });
  return (await whatWaits(db, row.id))!;
}

export const attachFileToReply = operation({
  name: 'AttachFileToReply',
  call: async ({ db }, actor: Actor, emailId: unknown, given: FileGiven): Promise<FileToSend> => {
    const row = await emailFor(db, actor, emailId);
    if (!replyableFrom(row.status)) throw new Refusal('conflict', 'emails.notReplyable');
    // Held until the file is kept: the reply does not leave meanwhile.
    const waits = await waitingHeld(db, row.id);
    if (waits?.mode === 'leaving') throw new Refusal('conflict', 'reply.leaving');
    const file = accepted(fileToKeep(given, await filesToSend(db, waits?.id)));
    return keepFile(db, await draftOf(db, row, actor.member.id, waits?.id), file);
  },
});
