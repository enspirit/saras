// Pure decisions about a reply that is leaving: sent by a member, and not handed to the mailbox yet
// (decision 0060). Who may take it back or have it leave now, and what is done with it when its
// time is up. No state is read or written here; every function is a table of inputs and outputs.
import { replyableFrom } from '../../../../shared/workflow.ts';
import type { EmailStatus } from '../../model/email.ts';
import type { MessageCode } from '../../../tooling/messages.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';

/** What is known of what is leaving, a reply or a new email: who sent it, and whether the mailbox was asked already. */
export interface Leaving {
  sentBy: number | null;
  handed: boolean;
}

/** The words of the refusals, for a reply or for a new email: the decisions are the same. */
export interface Said {
  notLeaving: MessageCode;
  notYours: MessageCode;
  left: MessageCode;
  mayHaveLeft: MessageCode;
}
export const OF_A_REPLY: Said = { notLeaving: 'reply.notLeaving', notYours: 'reply.notYours', left: 'reply.left', mayHaveLeft: 'reply.mayHaveLeft' };
export const OF_A_NEW_EMAIL: Said = { notLeaving: 'newEmail.notLeaving', notYours: 'newEmail.notFound', left: 'newEmail.left', mayHaveLeft: 'newEmail.mayHaveLeft' };

/**
 * Whether a member may decide of what is leaving, to take it back (UndoSendReply, UndoSendNewEmail) or to have it leave now
 * (SendReplyNow, SendNewEmailNow): each clause in the order it is checked.
 */
export function mayDecideOf(leaving: Leaving | undefined, memberId: number, said: Said = OF_A_REPLY): Verdict<true> {
  // DomPre: it is leaving.
  if (!leaving) return refuse('conflict', said.notLeaving);
  // ReqPre: the requester is who sent it.
  if (leaving.sentBy !== memberId) return refuse('forbidden', said.notYours);
  // ReqPre: the mailbox is not being asked to send it: one that is being delivered has left.
  return leaving.handed ? refuse('conflict', said.left) : accept(true);
}

/**
 * Why a message the mailbox refused did not leave, as its draft says it: that it weighs more than this mailbox takes, when the
 * refusal says so (552 of a mail server, 413 of a host), since that is for the member to mend; else that the mailbox did not send it.
 */
export const whyNotDelivered = (usual: MessageCode, kind: Record<string, unknown>): MessageCode =>
  Number(kind.responseCode) === 552 || Number(kind.status) === 413 ? 'files.refusedAsTooLarge' : usual;

/** What is done with what is leaving when its time is up: handed to the mailbox, or a draft again, and then why it did not leave. */
export type Fate = { hand: true } | { hand: false; notSent: MessageCode };

/** What is known of it then: whether it was handed already, whether who sent it may still use the mailbox, and whether its thread stands where a reply is written. */
export interface Due {
  handed: boolean;
  usable: boolean;
  /** Of a reply: where the thread of the email stands. A new email has no thread yet. */
  status?: EmailStatus;
}

/**
 * What becomes of what is to leave. One marked as handed was given to the mailbox by a server that stopped before recording it:
 * it is never handed again. One whose sender may no longer use the mailbox does not leave from it. Nor does a reply whose
 * thread was put meanwhile where no reply is written.
 */
export function fateOf({ handed, usable, status }: Due, said: Said = OF_A_REPLY): Fate {
  if (handed) return { hand: false, notSent: said.mayHaveLeft };
  if (!usable) return { hand: false, notSent: 'mailboxes.noLongerYours' };
  if (status && !replyableFrom(status)) return { hand: false, notSent: 'emails.notReplyable' };
  return { hand: true };
}
