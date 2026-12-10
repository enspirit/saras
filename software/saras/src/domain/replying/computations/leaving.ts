// Pure decisions about a reply that is leaving: sent by a member, and not handed to the mailbox yet
// (decision 0060). Who may take it back or have it leave now, and what is done with it when its
// time is up. No state is read or written here; every function is a table of inputs and outputs.
import { replyableFrom } from '../../../../shared/workflow.ts';
import type { EmailStatus } from '../../model/email.ts';
import type { MessageCode } from '../../../tooling/messages.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';

/** What is known of the reply of an email that is leaving: who sent it, and whether the mailbox was asked already. */
export interface Leaving {
  sentBy: number | null;
  handed: boolean;
}

/**
 * Whether a member may decide of the reply that is leaving, to take it back (UndoSendReply) or to
 * have it leave now (SendReplyNow): each clause in the order it is checked.
 */
export function mayDecideOf(leaving: Leaving | undefined, memberId: number): Verdict<true> {
  // DomPre: a reply to the email is leaving.
  if (!leaving) return refuse('conflict', 'reply.notLeaving');
  // ReqPre: the requester is who sent it.
  if (leaving.sentBy !== memberId) return refuse('forbidden', 'reply.notYours');
  // ReqPre: the mailbox is not being asked to send it: one that is being delivered has left.
  return leaving.handed ? refuse('conflict', 'reply.left') : accept(true);
}

/** What is done with a reply whose time is up: handed to the mailbox, or a draft again, and then why it did not leave. */
export type Fate = { hand: true } | { hand: false; notSent: MessageCode };

/**
 * What becomes of a reply that is to leave. One marked as handed was given to the mailbox by a
 * server that stopped before recording it: it is never handed again. One whose thread was put
 * meanwhile where no reply is written does not leave either.
 */
export function fateOf({ handed, status }: { handed: boolean; status: EmailStatus }): Fate {
  if (handed) return { hand: false, notSent: 'reply.mayHaveLeft' };
  if (!replyableFrom(status)) return { hand: false, notSent: 'emails.notReplyable' };
  return { hand: true };
}
