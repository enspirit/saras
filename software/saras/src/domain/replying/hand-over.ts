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
import { keepSent } from '../emails/state/sent-replies.ts';
import type { EmailRow } from '../model/email.ts';
import type { FileToKeep } from '../model/file-to-send.ts';
import type { AccountRow, SentAs } from '../model/mailbox.ts';
import { Refusal } from '../refusal.ts';
import type { Untransacted } from '../world.ts';
import { fateOf } from './computations/leaving.ts';
import { replySubject } from './computations/reply.ts';
import { decided, handedOnce, notDelivered } from './handing-over.ts';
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
  const not = await decided(tx, leaving.id, fateOf({ handed: Boolean(leaving.handed_at), status: found.row.status }));
  return not ?? { leaving, ...found, files: await filesToHand(tx, { email: found.row.id }) };
}

/**
 * The mailbox sends it, and it is kept as an email of its thread. Only what the mailbox refuses makes it a draft again: a
 * failure to record what left leaves it marked as handed, which is the truth, and it is never handed again.
 */
async function deliver(world: Untransacted, { leaving, row, mailbox, files }: Taken): Promise<HandOver> {
  const [to = [], cc = [], bcc = []]: string[][] = [JSON.parse(leaving.to_json), JSON.parse(leaving.cc_json), JSON.parse(leaving.bcc_json)];
  const html = leaving.final_html;
  const reply = { email: rowToEmail(row), to, cc, bcc, html, language: leaving.language ?? DEFAULT_LANGUAGE, messageId: leaving.message_id, files: outgoing(files) };
  let sentAs: SentAs;
  try {
    sentAs = await world.mail.providerFor(mailbox).send(reply);
  } catch (e) {
    return notDelivered(world, leaving.id, 'reply.notDelivered', e);
  }
  await world.db.transaction(async (tx) => {
    await keepSent(tx, { mailbox, row, to, cc, bcc, subject: replySubject(row.subject), text: htmlToText(html), html, sentAs, sentAt: new Date(), attachments: attachmentsKept(files) });
    await recordLeft(tx, leaving);
    await dropFiles(tx, { email: row.id });
  });
  return { left: true, wasEdited: leaving.was_edited };
}

/** Hands the reply of the email over, if `may` lets it. Refused when another is handing it: it has left. */
export const handOver = (world: Untransacted, emailId: unknown, may: MayHand): Promise<HandOver> =>
  handedOnce(world, `hand-over:${Number(emailId) || 0}`, 'reply.left', (tx) => take(tx, emailId, may), (taken: Taken) => deliver(world, taken));
