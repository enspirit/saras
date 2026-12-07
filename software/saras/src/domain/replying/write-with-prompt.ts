// WriteWithPrompt — a member asks the AI to write the reply the way one of the organisation's
// prompts describes, from the email received and from what they wrote: notes, instructions,
// a draft to rework, or nothing.
//
//   DomPre   an email whose content is still kept
//   DomPost  a proposal for the email, written with the prompt
//   ReqPre   the member may use the email's mailbox
//            the content of the email was not erased
//            the prompt is one of the organisation's
//            a key is in force (the LLM refuses otherwise)
//   ReqPost  written as the mailbox's address, ending with the member's signature
//            the member's past corrections on this prompt are taken into account
//            only what a reply may contain is kept of the answer
import { buildPromptMessages } from './computations/llm-prompts.ts';
import { llmSettings } from '../settings/computations/key-in-force.ts';
import { rowToEmail } from '../emails/computations/emails.ts';
import { contentIsKept } from './computations/replying.ts';
import type { Sql } from '../../tooling/db.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { emailFor } from '../emails/state/emails.ts';
import { lessonsFor, promptOf } from '../prompts/state/prompts.ts';
import type { Actor } from '../world.ts';
import { writeProposal, writtenSoFar } from './proposal.ts';
import type { Proposal } from './proposal.ts';

/** What the proposal is written from, read together: the email, with content; the prompt; what the member said of proposals made with it. */
async function writtenFrom(db: Sql, actor: Actor, request: { emailId: unknown; promptId: unknown }) {
  const email = await emailFor(db, actor, request.emailId);
  accepted(contentIsKept(email.body_text));
  const prompt = await promptOf(db, actor.organization.id, request.promptId);
  return { email, prompt, lessons: await lessonsFor(db, prompt.id, actor.member.id) };
}

export const writeWithPrompt = operation({
  name: 'WriteWithPrompt',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, request: { emailId: unknown; html: unknown; promptId: unknown }): Promise<Proposal> => {
    const { email, prompt, lessons } = await world.db.transaction((tx) => writtenFrom(tx, actor, request));
    const messages = buildPromptMessages({
      email: rowToEmail(email),
      prompt: { systemPrompt: prompt.system_prompt },
      ownAddress: email.account_email,
      signature: actor.member.signature,
      lessons,
      html: writtenSoFar(request.html),
    });
    return writeProposal(world, { emailId: email.id, action: 'prompt', promptId: prompt.id, messages, ...llmSettings(actor.organization, world) });
  },
});
