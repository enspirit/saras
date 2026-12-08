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
import { Refusal, accepted } from '../refusal.ts';
import type { Email } from '../model/email.ts';
import type { MailProvider, SentAs } from '../model/mailbox.ts';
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
  /** The step the member puts the thread in as they send ("Send and mark as…"); nothing when they say none: the thread then stands where it stood. */
  markAs?: unknown;
}

type Reply = { email: Email; to: string[]; cc: string[]; html: string; language: string; messageId: string };

/** Hands the reply to the mailbox: sent, or left in its drafts. What a sent one carries, when it is sent. A failure of the mailbox is told as such. */
async function giveToMailbox(provider: MailProvider, reply: Reply, mode: ReplyMode): Promise<SentAs | null> {
  try {
    if (mode === 'sent') return await provider.send(reply);
    await provider.saveDraft(reply);
    return null;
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
  // The Message-ID is the reply's own: a sent reply is kept as an email that carries it, so the folder the mailbox keeps it in gives it back as the same.
  const reply = { email: rowToEmail(row), to, cc, html, language: actor.member.language, messageId: newMessageId(mailbox.email) };
  const sentAs = await giveToMailbox(mail.providerFor(mailbox), reply, mode);
  const record = handOverRecord(html, proposal, request.changeReason);
  // The reply is recorded and, sent, kept as an email of its thread. The thread stands where it stood, unless the member said where to put it.
  await db.transaction(async (tx) => {
    if (sentAs) await keepSent(tx, { mailbox, row, to, cc, subject: replySubject(row.subject), text: htmlToText(html), html, sentAs, sentAt: new Date() });
    await recordReply(tx, { emailId: row.id, memberId: actor.member.id, mode, to, cc, html, ...record });
    if (sentAs && request.markAs) await sortByMember(tx, row.id, String(request.markAs));
  });
  return { wasEdited: record.edited };
}

/** What SendReply and FileReplyAsDraft have in common: all but what the mailbox is asked to do with the reply. */
export async function handOver(world: Untransacted, actor: Actor, request: ReplyRequest, mode: ReplyMode): Promise<{ wasEdited: boolean }> {
  const html = writtenSoFar(request.html);
  accepted(mayMarkAs(request.markAs));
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
