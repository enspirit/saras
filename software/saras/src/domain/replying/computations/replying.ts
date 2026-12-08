// Pure decisions about replying: what a proposal is, whether a reply may be handed over and
// what is recorded of it, which prompt writes a proposal nobody asked for. No state is read
// or written here; every function is a table of inputs and outputs.
import type { PromptAffinity } from '../../../../shared/prompt.ts';
import { bestPrompt } from '../../prompts/computations/prompt-affinity.ts';
import { isBlankHtml, textToHtml } from '../../../tooling/html.ts';
import { wasEdited } from './reply.ts';
import { htmlToText, isEmailAddress } from '../../../tooling/text.ts';
import type { EmailStatus } from '../../model/email.ts';
import type { DraftRow } from '../../model/reply.ts';
import { accept, refuse } from '../../refusal.ts';
import { replyableFrom } from '../../../../shared/workflow.ts';
import type { Verdict } from '../../refusal.ts';

/** A stored proposal as HTML. One made before proposals were rich text is plain text. */
export const proposalHtml = (proposal: Pick<DraftRow, 'action' | 'ai_text'>): string => (proposal.action ? proposal.ai_text : textToHtml(proposal.ai_text));

/** ReqPre of CheckTypos and ImproveStyle: there is something to work on. */
export const hasSomethingWritten = (html: string): Verdict<true> => (isBlankHtml(html) ? refuse('invalid', 'assist.nothingWritten') : accept(true));

/** ReqPre of WriteWithPrompt: the content of the email is still kept. */
export const contentIsKept = (bodyText: string): Verdict<true> => (bodyText ? accept(true) : refuse('gone', 'emails.contentErased'));

/**
 * Whether a reply may be handed to the mailbox (SendReply, FileReplyAsDraft): each clause in
 * the order it is checked.
 */
/**
 * What a reply may mark its thread as, besides where a reply puts it (replied): one of the values the organisation keeps. Nothing
 * when the member marks nothing. A value it does not keep is refused, as is replied, which the reply itself says.
 */
export function mayMarkAs(markAs: unknown, kept: string[]): Verdict<true> {
  if (markAs === undefined || markAs === null || markAs === '') return accept(true);
  return kept.includes(String(markAs)) && markAs !== 'sent' ? accept(true) : refuse('invalid', 'emails.invalidStatus');
}

export function mayHandOver({ status, inFlight, html, to, cc }: { status: EmailStatus; inFlight: boolean; html: string; to: string[]; cc: string[] }): Verdict<true> {
  // ReqPre: the reply is not empty.
  if (isBlankHtml(html)) return refuse('invalid', 'reply.empty');
  // ReqPre: it goes to someone.
  if (!to.length) return refuse('invalid', 'reply.noRecipient');
  // ReqPre: every recipient is an address.
  const bad = [...to, ...cc].find((address) => !isEmailAddress(address));
  if (bad) return refuse('invalid', 'reply.invalidAddress', { address: bad });
  // DomPre: the email is not replied yet, and no reply to it is on its way.
  // A reply is written from a step that allows one: the workflow says which (decision 0041). One being handed over is not handed over again.
  if (!replyableFrom(status)) return refuse('conflict', 'emails.notReplyable');
  if (inFlight) return refuse('conflict', 'emails.alreadyHandled');
  return accept(true);
}

/** What a hand-over records once the mailbox has taken the reply. */
export interface HandOverRecord {
  text: string;
  promptId: number | null;
  proposedText: string | null;
  edited: boolean;
  /** Kept only when the proposal was edited: a reason for a change that did not happen means nothing. */
  reason: string;
}

/** What is recorded of a reply: its text, the proposal it started from, and whether the member changed it. */
export function handOverRecord(html: string, proposal: Pick<DraftRow, 'action' | 'ai_text' | 'prompt_id'> | undefined, changeReason: string): HandOverRecord {
  const text = htmlToText(html);
  const proposedText = proposal ? htmlToText(proposalHtml(proposal)) : null;
  const edited = proposal ? wasEdited(proposedText, text) : false;
  return { text, promptId: proposal?.prompt_id ?? null, proposedText, edited, reason: edited ? changeReason : '' };
}

/** The prompt that writes a proposal nobody asked for: the one that suits the email best by its attributes, else the organisation's first. */
export const promptToPrepareWith = <P extends { affinity: PromptAffinity }>(prompts: P[], values: Record<string, string>): P | undefined => bestPrompt(prompts, values) ?? prompts[0];
