// CheckTypos — a member asks the AI to correct what they wrote, and nothing else.
import { buildTyposMessages } from './computations/llm-prompts.ts';
import { aiAllowed, llmSettings } from '../settings/computations/key-in-force.ts';
import { hasSomethingWritten } from './computations/replying.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { emailFor } from '../emails/state/emails.ts';
import type { Actor } from '../world.ts';
import { writeProposal, writtenSoFar } from './proposal.ts';
import type { Proposal } from './proposal.ts';

export const checkTypos = operation({
  name: 'CheckTypos',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, request: { emailId?: unknown; html: unknown }): Promise<Proposal> => {
    // Of a new email, which answers none, there is no email to find: what is written is all that is read, and nothing is kept of the answer.
    const email = request.emailId === undefined ? null : await world.db.transaction((tx) => emailFor(tx, actor, request.emailId));
    accepted(aiAllowed(actor.organization));
    const html = writtenSoFar(request.html);
    const settings = llmSettings(actor.organization, world);
    accepted(hasSomethingWritten(html));
    return writeProposal(world, { emailId: email?.id ?? null, action: 'typos', promptId: null, messages: buildTyposMessages({ html }), ...settings });
  },
});
