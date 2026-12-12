// SendNewEmail — a member sends an email that answers none, from a mailbox they may use. Nothing
// leaves yet: it is leaving, for the delay of the installation, as a reply is (decision 0060), and
// the draft the member names becomes it; with no draft, it is begun as it is sent. The mailbox is asked
// nothing here: handing it over is DeliverNewEmail's, or SendNewEmailNow's when who sent it does
// not wait. No thread is begun before it left (decision 0072).
import { maySend } from './computations/composing.ts';
import { named, writtenBy } from './given.ts';
import { leaveLater } from '../emails/state/leaving-replies.ts';
import { beginDraft, keepAsDraft } from '../emails/state/new-emails.ts';
import { mailboxById } from '../mailboxes/state/mailboxes.ts';
import type { NewEmailGiven } from '../model/new-email.ts';
import { operation } from '../operation.ts';
import { accepted, Refusal } from '../refusal.ts';
import { newMessageId } from '../replying/new-message-id.ts';
import type { Actor } from '../world.ts';

export const sendNewEmail = operation({
  name: 'SendNewEmail',
  call: async ({ db, config }, actor: Actor, given: NewEmailGiven): Promise<{ id: number; leavesAt: string }> => {
    const written = await writtenBy(db, actor, given);
    const mine = await named(db, actor, given.id);
    accepted(maySend(written, mine?.mode === 'leaving'));
    const id = mine?.id ?? (await beginDraft(db, actor, written));
    if (mine) await keepAsDraft(db, id, written);
    // The Message-ID is the email's own, made once: its thread is known by it, and the answers to it name it.
    const from = await mailboxById(db, written.mailboxId);
    const leavesAt = await leaveLater(db, { newEmail: id }, newMessageId(from.email), config.sendDelaySeconds);
    if (!leavesAt) throw new Refusal('conflict', 'newEmail.leaving');
    return { id, leavesAt: leavesAt.toISOString() };
  },
});
