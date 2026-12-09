// Pure decisions about replying: what a proposal is, whether a reply may be handed over and
// what is recorded of it, which prompt writes a proposal nobody asked for. No state is read
// or written here; every function is a table of inputs and outputs.
import type { PromptAffinity } from '../../../../shared/prompt.ts';
import { bestPrompt } from '../../prompts/computations/prompt-affinity.ts';
import { isBlankHtml, textToHtml } from '../../../tooling/html.ts';
import { wasEdited } from './reply.ts';
import { htmlToText, isEmailAddress } from '../../../tooling/text.ts';
import type { EmailStatus } from '../../model/email.ts';
import type { ProposalRow } from '../../model/reply.ts';
import { accept, refuse } from '../../refusal.ts';
import { isStep, replyableFrom } from '../../../../shared/workflow.ts';
import type { Verdict } from '../../refusal.ts';

/** A stored proposal as HTML. One made before proposals were rich text is plain text. */
export const proposalHtml = (proposal: Pick<ProposalRow, 'action' | 'ai_text'>): string => (proposal.action ? proposal.ai_text : textToHtml(proposal.ai_text));

/** ReqPre of CheckTypos and ImproveStyle: there is something to work on. */
export const hasSomethingWritten = (html: string): Verdict<true> => (isBlankHtml(html) ? refuse('invalid', 'assist.nothingWritten') : accept(true));

/** ReqPre of WriteWithPrompt: the content of the email is still kept. */
export const contentIsKept = (bodyText: string): Verdict<true> => (bodyText ? accept(true) : refuse('gone', 'emails.contentErased'));

/** Where a member may put a thread as they send a reply: a step of the workflow, or nowhere, when they say none. */
export function mayMarkAs(markAs: unknown): Verdict<true> {
  if (markAs === undefined || markAs === null || markAs === '') return accept(true);
  return isStep(markAs) ? accept(true) : refuse('invalid', 'emails.invalidStatus');
}

/**
 * Whether a reply may be kept as a draft (SaveReplyAsDraft), as it stands while it is written: its
 * recipients may still be missing, or not yet addresses. Each clause in the order it is checked.
 */
export function mayKeepAsDraft({ status, html }: { status: EmailStatus; html: string }): Verdict<true> {
  // ReqPre: the reply is not empty: an empty reply is no draft.
  if (isBlankHtml(html)) return refuse('invalid', 'reply.empty');
  // DomPre: a reply is written from a step that allows one: the workflow says which (decision 0041).
  return replyableFrom(status) ? accept(true) : refuse('conflict', 'emails.notReplyable');
}

/** Whether a reply may be handed to the mailbox (SendReply): each clause in the order it is checked. */
export function mayHandOver({ status, inFlight, html, to, cc, bcc }: { status: EmailStatus; inFlight: boolean; html: string; to: string[]; cc: string[]; bcc: string[] }): Verdict<true> {
  // ReqPre: the reply is not empty.
  if (isBlankHtml(html)) return refuse('invalid', 'reply.empty');
  // ReqPre: it goes to someone, and a copy, blind or not, is not that.
  if (!to.length) return refuse('invalid', 'reply.noRecipient');
  // ReqPre: every recipient is an address.
  const bad = [...to, ...cc, ...bcc].find((address) => !isEmailAddress(address));
  if (bad) return refuse('invalid', 'reply.invalidAddress', { address: bad });
  // DomPre: a reply is written from a step that allows one: the workflow says which (decision 0041). One being handed over is not handed over again.
  if (!replyableFrom(status)) return refuse('conflict', 'emails.notReplyable');
  if (inFlight) return refuse('conflict', 'emails.alreadyHandled');
  return accept(true);
}

/** What is recorded of a reply, sent or kept as a draft. */
export interface HandOverRecord {
  text: string;
  promptId: number | null;
  proposedText: string | null;
  /** The proposal it started from, for a draft to be resumed with it. */
  proposalId: number | null;
  edited: boolean;
}

/** What is recorded of a reply: its text, the proposal it started from, and whether the member changed it. */
export function handOverRecord(html: string, proposal: Pick<ProposalRow, 'id' | 'action' | 'ai_text' | 'prompt_id'> | undefined): HandOverRecord {
  const text = htmlToText(html);
  const proposedText = proposal ? htmlToText(proposalHtml(proposal)) : null;
  const edited = proposal ? wasEdited(proposedText, text) : false;
  return { text, promptId: proposal?.prompt_id ?? null, proposalId: proposal?.id ?? null, proposedText, edited };
}

/** The prompt that writes a proposal nobody asked for: the one that suits the email best by its attributes, else the organisation's first. */
export const promptToPrepareWith = <P extends { affinity: PromptAffinity }>(prompts: P[], values: Record<string, string>): P | undefined => bestPrompt(prompts, values) ?? prompts[0];
