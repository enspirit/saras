// SendReply — a member sends their reply from the mailbox the email arrived in.
//
//   fetch    the email, held so that no other sending of it is under way
//   decide   may it be sent                                         (pure: mayHandOver)
//   execute  the mailbox sends it; what is recorded is worked out   (pure: handOverRecord)
//            and kept, the draft of the email becoming the reply sent
import { errorMessage } from '../../tooling/errors.ts';
import { htmlToText } from '../../tooling/text.ts';
import { rowToEmail } from '../emails/computations/emails.ts';
import { handOverRecord, mayHandOver, mayMarkAs } from './computations/replying.ts';
import { replySubject } from './computations/reply.ts';
import { newMessageId } from './new-message-id.ts';
import { Refusal, accepted } from '../refusal.ts';
import type { MailProvider, SentAs } from '../model/mailbox.ts';
import type { OutgoingReply, ReplyRequest } from '../model/reply.ts';
import { emailFor, sortByMember } from '../emails/state/emails.ts';
import { keepSent } from '../emails/state/sent-replies.ts';
import type { OwnedEmailRow } from '../emails/state/emails.ts';
import { mailboxById } from '../mailboxes/state/mailboxes.ts';
import { proposalOf, recordReply } from '../emails/state/proposals.ts';
import { operation } from '../operation.ts';
import type { Actor, Untransacted } from '../world.ts';
import { writtenSoFar } from './proposal.ts';

/** Has the mailbox send the reply, and tells what the sent message carries. A failure of the mailbox is told as such. */
async function sentBy(provider: MailProvider, reply: OutgoingReply): Promise<SentAs> {
  try {
    return await provider.send(reply);
  } catch (e) {
    throw new Refusal('upstream', 'reply.sendFailed', { detail: errorMessage(e) });
  }
}

/** Sends, then records what was sent, by whom, and whether the proposal was edited: no transaction is held while the mailbox is asked. */
async function sendAndRecord({ db, mail }: Untransacted, actor: Actor, row: OwnedEmailRow, request: ReplyRequest, html: string): Promise<{ wasEdited: boolean }> {
  const { to, cc, bcc } = request;
  const { proposal, mailbox } = await db.transaction(async (tx) => ({
    proposal: request.proposalId ? await proposalOf(tx, row.id, request.proposalId) : undefined,
    mailbox: await mailboxById(tx, row.account_id),
  }));
  // The Message-ID is the reply's own: a sent reply is kept as an email that carries it, so the folder the mailbox keeps it in gives it back as the same.
  const reply = { email: rowToEmail(row), to, cc, bcc, html, language: actor.member.language, messageId: newMessageId(mailbox.email) };
  const sentAs = await sentBy(mail.providerFor(mailbox), reply);
  const record = handOverRecord(html, proposal);
  // The reply is recorded and kept as an email of its thread. The thread stands where it stood, unless the member said where to put it.
  await db.transaction(async (tx) => {
    await keepSent(tx, { mailbox, row, to, cc, bcc, subject: replySubject(row.subject), text: htmlToText(html), html, sentAs, sentAt: new Date() });
    await recordReply(tx, { emailId: row.id, memberId: actor.member.id, mode: 'sent', to, cc, bcc, html, ...record });
    if (request.markAs) await sortByMember(tx, row.id, String(request.markAs));
  });
  return { wasEdited: record.edited };
}

async function send(world: Untransacted, actor: Actor, request: ReplyRequest): Promise<{ wasEdited: boolean }> {
  const html = writtenSoFar(request.html);
  accepted(mayMarkAs(request.markAs));
  const email = (id: unknown): Promise<OwnedEmailRow> => world.db.transaction((tx) => emailFor(tx, actor, id));
  const asked = await email(request.emailId);
  // One sending at a time per email, whichever server is asked, so that a double click cannot send twice.
  const release = await world.db.holdIfFree(`hand-over:${asked.id}`);
  try {
    // Read again once it is held: a sending that has just ended may have moved its thread. Not held, a reply is on its way.
    const row = release ? await email(asked.id) : asked;
    accepted(mayHandOver({ status: row.status, inFlight: !release, html, to: request.to, cc: request.cc, bcc: request.bcc }));
    return await sendAndRecord(world, actor, row, request, html);
  } finally {
    await release?.();
  }
}

export const sendReply = operation({
  name: 'SendReply',
  transactionPolicy: 'within_call',
  call: (world, actor: Actor, request: ReplyRequest): Promise<{ wasEdited: boolean }> => send(world, actor, request),
});
