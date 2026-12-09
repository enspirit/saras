// FileProposalAsDraft — the backend files a proposal it just prepared in the Drafts folder
// of the mailbox, for its owner to finish and send from their mail client. Nothing is sent.
// The last step of PrepareProposals, whose specification says it.
import { replyRecipients } from './computations/reply.ts';
import { htmlToText } from '../../tooling/text.ts';
import type { Email } from '../model/email.ts';
import type { AccountRow } from '../model/mailbox.ts';
import type { UserRow } from '../model/member.ts';
import { recordReply } from '../emails/state/proposals.ts';
import { standsAfterReply } from '../sorting/stands-after-reply.ts';
import { organizationById } from '../access/state/members.ts';
import type { UntransactedReach } from '../world.ts';
import type { Proposal } from './proposal.ts';
import { newMessageId } from './new-message-id.ts';

export async function fileProposalAsDraft({ db, mail }: Pick<UntransactedReach, 'db' | 'mail'>, mailbox: AccountRow, owner: UserRow, email: Email, proposal: Proposal): Promise<void> {
  const { to, cc } = replyRecipients(email, mailbox.email, false);
  if (!to.length) return;
  await mail.providerFor(mailbox).saveDraft({ email, to, cc, html: proposal.html, language: owner.language, messageId: newMessageId(mailbox.email) });
  const text = htmlToText(proposal.html);
  const record = { emailId: email.id, memberId: owner.id, promptId: proposal.promptId, proposedText: text, text, html: proposal.html, edited: false, reason: '', mode: 'draft' as const, to, cc };
  await db.transaction(async (tx) => {
    await recordReply(tx, record);
    await standsAfterReply(tx, await organizationById(tx, mailbox.org_id), email.id);
  });
}
