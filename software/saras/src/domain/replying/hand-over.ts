// What SendReply and FileReplyAsDraft have in common: the reply is handed to the mailbox,
// one way or the other, and what happened to the proposal on the way is recorded.
//
//   fetch    the email, held so that no other hand-over of it is under way
//   decide   may it be handed over                                  (pure: mayHandOver)
//   execute  the mailbox takes it; what is recorded is worked out   (pure: handOverRecord)
//            and kept, and the email is replied
import { errorMessage } from '../../tooling/errors.ts';
import { htmlToText } from '../../tooling/text.ts';
import { rowToEmail } from '../emails/computations/emails.ts';
import type { ReplyMode } from '../model/reply.ts';
import { handOverRecord, mayHandOver, mayMarkAs } from './computations/replying.ts';
import { replySubject } from './computations/reply.ts';
import { newMessageId } from './new-message-id.ts';
import { STATUS } from '../../../shared/attribute.ts';
import { standsAfterReply } from '../sorting/stands-after-reply.ts';
import { attributeOf } from '../attributes/state/attributes.ts';
import { Refusal, accepted } from '../refusal.ts';
import type { Email } from '../model/email.ts';
import type { MailProvider } from '../model/mailbox.ts';
import { emailFor, sortByMember } from '../emails/state/emails.ts';
import { keepSent } from '../emails/state/sent-replies.ts';
import type { OwnedEmailRow } from '../emails/state/emails.ts';
import { mailboxById } from '../mailboxes/state/mailboxes.ts';
import { proposalOf, recordReply } from '../emails/state/proposals.ts';
import type { Actor, Untransacted } from '../world.ts';
import { writtenSoFar } from './proposal.ts';

export interface ReplyRequest {
  emailId: unknown;
  html: unknown;
  to: string[];
  cc: string[];
  /** The proposal the reply started from, when there was one. */
  proposalId: number;
  /** Why the member changed the proposal, in their words. */
  changeReason: string;
  /** Where the thread is marked as standing once the reply is sent, the member's verdict; nothing when none is. */
  markAs?: unknown;
}

type Reply = { email: Email; to: string[]; cc: string[]; html: string; language: string; messageId: string };

/** Hands the reply to the mailbox: sent, or left in its drafts. A failure of the mailbox is told as such. */
async function giveToMailbox(provider: MailProvider, reply: Reply, mode: ReplyMode): Promise<void> {
  try {
    await (mode === 'draft' ? provider.saveDraft(reply) : provider.send(reply));
  } catch (e) {
    throw new Refusal('upstream', mode === 'draft' ? 'reply.draftFailed' : 'reply.sendFailed', { detail: errorMessage(e) });
  }
}

/** Hands over, then records what was handed over, by whom, and whether the proposal was edited: no transaction is held while the mailbox is asked. */
async function handOverAndRecord({ db, mail }: Untransacted, actor: Actor, row: OwnedEmailRow, request: ReplyRequest, html: string, mode: ReplyMode): Promise<{ wasEdited: boolean }> {
  const { to, cc } = request;
  const { proposal, mailbox } = await db.transaction(async (tx) => ({
    proposal: request.proposalId ? await proposalOf(tx, row.id, request.proposalId) : undefined,
    mailbox: await mailboxById(tx, row.account_id),
  }));
  // The Message-ID is the reply's own: a sent reply is kept as an email that carries it, so the Sent folder gives it back as the same.
  const messageId = newMessageId(mailbox.email);
  await giveToMailbox(mail.providerFor(mailbox), { email: rowToEmail(row), to, cc, html, language: actor.member.language, messageId }, mode);
  const record = handOverRecord(html, proposal, request.changeReason);
  // The reply is recorded, and the thread marked as the member said, in one transaction: the mark comes after replied.
  await db.transaction(async (tx) => {
    const sentAs = mode === 'sent' ? await keepSent(tx, { mailbox, row, to, cc, subject: replySubject(row.subject), text: htmlToText(html), html, messageId, sentAt: new Date() }) : null;
    await recordReply(tx, { emailId: row.id, memberId: actor.member.id, mode, to, cc, html, sentAs, ...record });
    await standsAfterReply(tx, actor.organization, row.id);
    if (mode === 'sent' && request.markAs) await sortByMember(tx, row.id, String(request.markAs));
  });
  return { wasEdited: record.edited };
}

/** What SendReply and FileReplyAsDraft have in common: all but what the mailbox is asked to do with the reply. */
export async function handOver(world: Untransacted, actor: Actor, request: ReplyRequest, mode: ReplyMode): Promise<{ wasEdited: boolean }> {
  const html = writtenSoFar(request.html);
  const kept = await world.db.transaction(async (tx) => (await attributeOf(tx, actor.organization, STATUS)).values.map((value) => value.key));
  accepted(mayMarkAs(request.markAs, kept));
  const email = (id: unknown): Promise<OwnedEmailRow> => world.db.transaction((tx) => emailFor(tx, actor, id));
  const asked = await email(request.emailId);
  // One hand-over at a time per email, whichever server is asked, so that a double click cannot send twice.
  const release = await world.db.holdIfFree(`hand-over:${asked.id}`);
  try {
    // Read again once it is held: a hand-over that has just ended has replied it. Not held, a reply is on its way.
    const row = release ? await email(asked.id) : asked;
    accepted(mayHandOver({ status: row.status, inFlight: !release, html, to: request.to, cc: request.cc }));
    return await handOverAndRecord(world, actor, row, request, html, mode);
  } finally {
    await release?.();
  }
}
