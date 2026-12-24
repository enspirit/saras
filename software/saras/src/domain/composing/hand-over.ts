// Handing a new email that is leaving to the mailbox it leaves from: what DeliverNewEmail does
// when its time is up, SendNewEmailNow when who sent it does not wait, and DeliverDueNewEmails for
// each that is due. As a reply is handed over (replying/hand-over.ts, decision 0060): one at a time
// per email, whichever server is asked; marked as handed, in a transaction of its own, before the
// mailbox is asked; and never handed again once so marked. When it left it begins its thread, in
// the step it was written for (decision 0072). What the two share is in replying/handing-over.ts (decision 0078).
import { htmlToText } from '../../tooling/text.ts';
import type { Sql } from '../../tooling/db.ts';
import { attachmentsKept, outgoing } from '../emails/computations/files.ts';
import { keepBegun } from '../emails/state/begun-threads.ts';
import { dropFiles, filesToHand } from '../emails/state/files-to-send.ts';
import { mailboxById, stillUsable } from '../mailboxes/state/mailboxes.ts';
import type { FileToKeep } from '../model/file-to-send.ts';
import type { AccountRow } from '../model/mailbox.ts';
import type { NewEmailRow } from '../model/new-email.ts';
import { Refusal } from '../refusal.ts';
import { decided, handedOnce, recipientsOf, sentThenKept } from '../replying/handing-over.ts';
import type { NotLeft } from '../replying/handing-over.ts';
import type { Untransacted } from '../world.ts';
import { fateOf, OF_A_NEW_EMAIL } from '../replying/computations/leaving.ts';
import { forwardedFiles } from './forwarding.ts';
import { newEmailKept, recordBegun } from '../emails/state/new-emails.ts';
import type { Leaving } from '../replying/computations/leaving.ts';

/** What became of it: it left, and is this email; or it did not and is a draft again, which says why. */
export type HandOver = { left: true; emailId: number; threadId: number } | NotLeft;

/** What is known of a new email as to who decides of it while it is leaving: none when it is not. */
export const leavingOfNew = (kept: NewEmailRow | undefined): Leaving | undefined => (kept?.mode === 'leaving' ? { sentBy: kept.user_id, handed: Boolean(kept.handed_at) } : undefined);

/** Who may have it handed over: given the new email kept under the number, none when none is, it throws the refusal. */
export type MayHand = (kept: NewEmailRow | undefined) => void;

interface Taken {
  kept: NewEmailRow;
  mailbox: AccountRow;
  /** The files that waited to be sent with it (decision 0073). */
  files: FileToKeep[];
}

/** Decides of it, in one transaction: marked as handed, it is this caller's to hand; a draft again, it tells why. */
async function take(tx: Sql, id: unknown, may: MayHand): Promise<Taken | NotLeft> {
  const kept = await newEmailKept(tx, id);
  may(kept);
  if (kept?.mode !== 'leaving') throw new Refusal('conflict', 'newEmail.notLeaving');
  const not = await decided(tx, kept.id, fateOf({ handed: Boolean(kept.handed_at), usable: await stillUsable(tx, kept.account_id, kept.user_id) }, OF_A_NEW_EMAIL));
  return not ?? { kept, mailbox: await mailboxById(tx, kept.account_id), files: await filesToHand(tx, kept.id) };
}

/** The mailbox sends it, with the files of the email it forwards when it forwards one, and it is kept as the first email of the thread it begins (sentThenKept). */
function deliver(world: Untransacted, { kept, mailbox, files }: Taken): Promise<HandOver> {
  // Dated when it is handed over, not when the host answered: what answers it at once is not before it.
  const [to, { subject, html }, sentAt] = [recipientsOf(kept), kept, new Date()];
  let all = outgoing(files);
  const send = async () => {
    all = [...all, ...(await forwardedFiles(world, kept, mailbox))];
    return world.mail.providerFor(mailbox).begin({ subject, ...to, html, messageId: kept.message_id ?? '', files: all });
  };
  return sentThenKept(world, kept.id, 'newEmail.notDelivered', send, async (tx, sentAs) => {
    const attachments = attachmentsKept(all.map(({ name, type, content }) => ({ name, type, size: content.length })));
    const begun = await keepBegun(tx, { mailbox, status: kept.status, values: kept.attributes_json, ...to, subject, text: htmlToText(html), html, sentAs, sentAt, attachments });
    // Nothing is kept of its files, nor of what it said: the row says the email it began, and who wrote it.
    await dropFiles(tx, kept.id);
    await recordBegun(tx, kept.id, begun.emailId);
    return { left: true as const, ...begun };
  });
}

/** Hands the new email over, if `may` lets it. Refused when another is handing it: it has left. */
export const handOver = (world: Untransacted, id: unknown, may: MayHand): Promise<HandOver> =>
  handedOnce(world, `hand-over-new:${Number(id) || 0}`, 'newEmail.left', (tx) => take(tx, id, may), (taken: Taken) => deliver(world, taken));
