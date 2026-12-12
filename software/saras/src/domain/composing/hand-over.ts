// Handing a new email that is leaving to the mailbox it leaves from: what DeliverNewEmail does
// when its time is up, SendNewEmailNow when who sent it does not wait, and DeliverDueNewEmails for
// each that is due. As a reply is handed over (replying/hand-over.ts, decision 0060): one at a time
// per email, whichever server is asked; marked as handed, in a transaction of its own, before the
// mailbox is asked; and never handed again once so marked. When it left it begins its thread, in
// the step it was written for (decision 0072).
import { errorMessage } from '../../tooling/errors.ts';
import type { MessageCode } from '../../tooling/messages.ts';
import { htmlToText } from '../../tooling/text.ts';
import type { Sql } from '../../tooling/db.ts';
import { attachmentsKept, outgoing } from '../emails/computations/files.ts';
import { keepBegun } from '../emails/state/begun-threads.ts';
import { dropFiles, filesToHand } from '../emails/state/files-to-send.ts';
import { mailboxById } from '../mailboxes/state/mailboxes.ts';
import type { FilesHolder, FileToKeep } from '../model/file-to-send.ts';
import type { AccountRow, SentAs } from '../model/mailbox.ts';
import type { NewEmailRow } from '../model/new-email.ts';
import { Refusal } from '../refusal.ts';
import type { RefusalKind } from '../refusal.ts';
import type { Untransacted } from '../world.ts';
import { fateOf } from './computations/composing.ts';
import { backToDraft, forgetLeft, markHanded, newEmailKept } from './state/new-emails.ts';

/** What became of it: it left, and is this email; or it did not and is a draft again, which says why. */
export type HandOver = { left: true; emailId: number; threadId: number } | { left: false; kind: RefusalKind; problem: MessageCode; detail?: string };

/** Who may have it handed over: given the new email kept under the number, none when none is, it throws the refusal. */
export type MayHand = (kept: NewEmailRow | undefined) => void;

interface Taken {
  kept: NewEmailRow;
  mailbox: AccountRow;
  /** The files that waited to be sent with it (decision 0073). */
  files: FileToKeep[];
}

/** What holds the files of a new email: who writes it, in the organisation they write it in. */
const holderOf = (kept: NewEmailRow): FilesHolder => ({ organization: kept.org_id, member: kept.user_id });

/** Decides of it, in one transaction: marked as handed, it is this caller's to hand; a draft again, it tells why. */
async function take(tx: Sql, id: unknown, may: MayHand): Promise<Taken | Extract<HandOver, { left: false }>> {
  const kept = await newEmailKept(tx, id);
  may(kept);
  if (kept?.mode !== 'leaving') throw new Refusal('conflict', 'newEmail.notLeaving');
  const fate = fateOf(Boolean(kept.handed_at));
  if (fate.hand) await markHanded(tx, kept.id);
  else await backToDraft(tx, kept.id, fate.notSent);
  return fate.hand ? { kept, mailbox: await mailboxById(tx, kept.account_id), files: await filesToHand(tx, holderOf(kept)) } : { left: false, kind: 'conflict', problem: fate.notSent };
}

/** The mailbox did not send it: it is a draft again, which says so. */
async function notDelivered({ db }: Untransacted, kept: NewEmailRow, e: unknown): Promise<HandOver> {
  await db.transaction((tx) => backToDraft(tx, kept.id, 'newEmail.notDelivered'));
  return { left: false, kind: 'upstream', problem: 'reply.sendFailed', detail: errorMessage(e) };
}

/** The mailbox sends it, and it is kept as the first email of the thread it begins. Only what the mailbox refuses makes it a draft again. */
async function deliver(world: Untransacted, { kept, mailbox, files }: Taken): Promise<HandOver> {
  const [to = [], cc = [], bcc = []]: string[][] = [JSON.parse(kept.to_json), JSON.parse(kept.cc_json), JSON.parse(kept.bcc_json)];
  const { subject, html } = kept;
  let sentAs: SentAs;
  try {
    sentAs = await world.mail.providerFor(mailbox).begin({ subject, to, cc, bcc, html, messageId: kept.message_id ?? '', files: outgoing(files) });
  } catch (e) {
    return notDelivered(world, kept, e);
  }
  const begun = await world.db.transaction(async (tx) => {
    await forgetLeft(tx, kept.id);
    await dropFiles(tx, holderOf(kept));
    return keepBegun(tx, { mailbox, status: kept.status, values: kept.attributes_json, to, cc, bcc, subject, text: htmlToText(html), html, sentAs, sentAt: new Date(), attachments: attachmentsKept(files) });
  });
  return { left: true, ...begun };
}

/** Hands the new email over, if `may` lets it. Refused when another is handing it: it has left. */
export async function handOver(world: Untransacted, id: unknown, may: MayHand): Promise<HandOver> {
  const release = await world.db.holdIfFree(`hand-over-new:${Number(id) || 0}`);
  if (!release) throw new Refusal('conflict', 'newEmail.left');
  try {
    const taken = await world.db.transaction((tx) => take(tx, id, may));
    return 'left' in taken ? taken : await deliver(world, taken);
  } finally {
    await release();
  }
}
