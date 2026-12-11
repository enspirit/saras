// SendNewEmail — a member sends an email that answers none, from a mailbox they may use. Nothing
// leaves yet: it is leaving, for the delay of the installation, as a reply is (decision 0060), and
// the draft the member had becomes it. The mailbox is asked nothing here: handing it over is
// DeliverNewEmail's, or SendNewEmailNow's when who sent it does not wait. No thread is begun
// before it left (decision 0072).
import { maySend } from './computations/composing.ts';
import { writtenBy } from './given.ts';
import { keepAsDraft, leaveLater, newEmailOf } from './state/new-emails.ts';
import { mailboxById } from '../mailboxes/state/mailboxes.ts';
import type { NewEmailGiven } from '../model/new-email.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { newMessageId } from '../replying/new-message-id.ts';
import type { Actor } from '../world.ts';

export const sendNewEmail = operation({
  name: 'SendNewEmail',
  call: async ({ db, config }, actor: Actor, given: NewEmailGiven): Promise<{ leavesAt: string }> => {
    const written = await writtenBy(db, actor, given);
    const mine = await newEmailOf(db, actor);
    accepted(maySend(written, mine?.mode === 'leaving'));
    await keepAsDraft(db, actor, written);
    // The Message-ID is the email's own, made once: its thread is known by it, and the answers to it name it.
    const from = await mailboxById(db, written.mailboxId);
    const leavesAt = await leaveLater(db, actor, newMessageId(from.email), config.sendDelaySeconds);
    return { leavesAt: leavesAt.toISOString() };
  },
});
