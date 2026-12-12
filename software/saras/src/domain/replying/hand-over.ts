// Handing a reply that is leaving to the mailbox the email arrived in: what DeliverReply does when
// its time is up, SendReplyNow when who sent it does not wait, and DeliverDueReplies for each that
// is due (decision 0060). One at a time per email, whichever server is asked. The reply is marked
// as handed, in a transaction of its own, before the mailbox is asked: no transaction is held
// while it is, and a reply found so marked is never handed again: as a new email is, which is a row of the
// same table (handing-over.ts, decision 0078).
import { htmlToText } from '../../tooling/text.ts';
import type { Sql } from '../../tooling/db.ts';
import { rowToEmail } from '../emails/computations/emails.ts';
import { attachmentsKept, outgoing } from '../emails/computations/files.ts';
import { dropFiles, filesToHand } from '../emails/state/files-to-send.ts';
import { emailToAnswer, leavingOf, recordLeft } from '../emails/state/leaving-replies.ts';
import type { LeavingRow } from '../emails/state/leaving-replies.ts';
import { stillUsable } from '../mailboxes/state/mailboxes.ts';
import { keepSent } from '../emails/state/sent-replies.ts';
import type { EmailRow } from '../model/email.ts';
import type { FileToKeep } from '../model/file-to-send.ts';
import type { AccountRow } from '../model/mailbox.ts';
import { Refusal } from '../refusal.ts';
import type { Untransacted } from '../world.ts';
import { fateOf } from './computations/leaving.ts';
import { replySubject } from './computations/reply.ts';
import { decided, handedOnce, recipientsOf, sentThenKept } from './handing-over.ts';
import type { NotLeft } from './handing-over.ts';

/** What became of the reply: it left, or it did not and is a draft again, which says why. */
export type HandOver = { left: true; wasEdited: boolean } | NotLeft;

/** Who may have it handed over: given the reply that is leaving, none when none is, it throws the refusal. */
export type MayHand = (leaving: LeavingRow | undefined) => void;

interface Taken {
  leaving: LeavingRow;
  row: EmailRow;
  mailbox: AccountRow;
  /** The files that waited to be sent with it (decision 0073). */
  files: FileToKeep[];
}

/** The language of the line that introduces the quoted original, when who sent the reply is a member no more. */
const DEFAULT_LANGUAGE = 'en';

/** Decides of the reply, in one transaction: marked as handed, it is this caller's to hand; a draft again, it tells why. */
async function take(tx: Sql, emailId: unknown, may: MayHand): Promise<Taken | NotLeft> {
  const found = await emailToAnswer(tx, emailId);
  if (!found) throw new Refusal('notFound', 'emails.notFound');
  const leaving = await leavingOf(tx, found.row.id);
  may(leaving);
  if (!leaving) throw new Refusal('conflict', 'reply.notLeaving');
  const not = await decided(tx, leaving.id, fateOf({ handed: Boolean(leaving.handed_at), usable: await stillUsable(tx, found.mailbox.id, leaving.user_id), status: found.row.status }));
  return not ?? { leaving, ...found, files: await filesToHand(tx, leaving.id) };
}

/** The mailbox sends it, and it is kept as an email of its thread (sentThenKept). */
function deliver(world: Untransacted, { leaving, row, mailbox, files }: Taken): Promise<HandOver> {
  // Dated when it is handed over, not when the host answered: what answers it at once is not before it.
  const [to, html, sentAt] = [recipientsOf(leaving), leaving.final_html, new Date()];
  const reply = { email: rowToEmail(row), ...to, html, language: leaving.language ?? DEFAULT_LANGUAGE, messageId: leaving.message_id, files: outgoing(files) };
  return sentThenKept(world, leaving.id, 'reply.notDelivered', () => world.mail.providerFor(mailbox).send(reply), async (tx, sentAs) => {
    await keepSent(tx, { mailbox, row, ...to, subject: replySubject(row.subject), text: htmlToText(html), html, sentAs, sentAt, attachments: attachmentsKept(files) });
    await recordLeft(tx, leaving);
    await dropFiles(tx, leaving.id);
    return { left: true as const, wasEdited: leaving.was_edited };
  });
}

/** Hands the reply of the email over, if `may` lets it. Refused when another is handing it: it has left. */
export const handOver = (world: Untransacted, emailId: unknown, may: MayHand): Promise<HandOver> =>
  handedOnce(world, `hand-over:${Number(emailId) || 0}`, 'reply.left', (tx) => take(tx, emailId, may), (taken: Taken) => deliver(world, taken));
