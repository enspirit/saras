// What the three kinds of AI help have in common: ask the LLM, keep of its answer only what
// a reply may contain, and keep the result as a proposal for the email. What is asked of a new email, which answers none, is
// kept by nothing: the proposal has no number.
import type { Proposal } from '../../../shared/reply.ts';
import { sanitizeHtml, stripCodeFence } from '../../tooling/html.ts';
import type { ChatMessage } from '../model/llm.ts';
import type { AssistAction } from '../model/reply.ts';
import { keepProposal } from '../emails/state/proposals.ts';
import type { UntransactedReach } from '../world.ts';

/** A proposal as the member receives it. */
export type { Proposal } from '../../../shared/reply.ts';

/** What the member wrote, reduced to what a reply may contain, however it arrived. */
export const writtenSoFar = (html: unknown): string => sanitizeHtml(typeof html === 'string' ? html.slice(0, 200_000) : '');

/** Asks the LLM and keeps its answer as a proposal. `keyAndModel` are those in force for whoever asks. */
export async function writeProposal(
  { db, llm }: Pick<UntransactedReach, 'db' | 'llm'>,
  ask: { emailId: number | null; action: AssistAction; promptId: number | null; messages: ChatMessage[]; apiKey: string; model: string },
): Promise<Proposal> {
  const answer = await llm.chat({ apiKey: ask.apiKey, model: ask.model, messages: ask.messages, maxTokens: 3000 });
  // Whatever the model returned, only the elements a reply may contain are kept.
  const html = sanitizeHtml(stripCodeFence(answer.text));
  const { emailId } = ask;
  const id = emailId === null ? 0 : await db.transaction((tx) => keepProposal(tx, { emailId, action: ask.action, promptId: ask.promptId, model: answer.model, html }));
  return { id, action: ask.action, promptId: ask.promptId, model: answer.model, provider: answer.provider, html };
}
