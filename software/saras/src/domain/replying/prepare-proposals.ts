// PrepareProposals — the software writes a proposal for each email to handle that has none. It is
// performed by the software, never by a person: a fetch triggers it when the organisation writes at
// fetch, and a member's request asks for it at any time (prepare-proposals-now.ts).
//
//   DomPre   emails to handle, with content and no proposal
//   DomPost  each has a proposal
//   ReqPre   a key is in force for the organisation
//            the organisation has a prompt
//   ReqPost  written with the prompt that suits the email best by its attributes, else the organisation's first
//            with the organisation's key and model; as the mailbox's owner: their signature and past corrections
//            at most MAX_PREPARED per run, most recent first
//            when the organisation has them filed in the mailbox, each is then filed: FileProposalAsDraft
//   ReqTrig  after the sorting of a fetch, when the organisation writes at fetch; and when a member asks
import { errorMessage } from '../../tooling/errors.ts';
import { LlmError } from '../../tooling/llm/openrouter.ts';
import { buildPromptMessages } from '../computations/llm-prompts.ts';
import { llmSettings } from '../computations/key-in-force.ts';
import { problem } from '../../tooling/messages.ts';
import type { ServerProblem } from '../../tooling/messages.ts';
import { rowToEmail } from '../computations/emails.ts';
import type { AccountRow } from '../model/mailbox.ts';
import type { UserRow } from '../model/member.ts';
import type { OrganizationRow } from '../model/organization.ts';
import { promptToPrepareWith } from '../computations/replying.ts';
import { emailsAwaitingProposal } from '../state/emails.ts';
import { memberById, organizationById } from '../state/members.ts';
import { valuesOf } from '../computations/prompt-affinity.ts';
import { lessonsFor, promptsWithAffinity } from '../state/prompts.ts';
import type { Reach } from '../world.ts';
import { fileProposalAsDraft } from './file-proposal-as-draft.ts';
import { writeProposal } from './proposal.ts';

/** A full folder is not drafted in one go. */
const MAX_PREPARED = 10;

/** Returns what went wrong, if anything: a fetch records it on the mailbox. */
export async function prepareProposals(world: Reach, mailbox: AccountRow, organization: OrganizationRow, owner: UserRow): Promise<ServerProblem | null> {
  const { db } = world;
  const settings = llmSettings(organization, world);
  const prompts = await promptsWithAffinity(db, organization.id);
  if (!settings.apiKey || !prompts.length) return null;
  try {
    for (const row of await emailsAwaitingProposal(db, mailbox.id, MAX_PREPARED)) {
      const email = rowToEmail(row);
      const prompt = promptToPrepareWith(prompts, valuesOf({ status: row.status, attributes: JSON.parse(row.attributes_json) }))!;
      const messages = buildPromptMessages({ email, prompt: { systemPrompt: prompt.system_prompt }, ownAddress: mailbox.email, signature: owner.signature, lessons: await lessonsFor(db, prompt.id, owner.id), html: '' });
      const proposal = await writeProposal(world, { emailId: row.id, action: 'prompt', promptId: prompt.id, messages, ...settings });
      if (organization.automation === 'mailbox') await fileProposalAsDraft(world, mailbox, owner, email, proposal);
    }
    return null;
  } catch (e) {
    return e instanceof LlmError ? e.problem : problem('sync.prepareFailed', { detail: errorMessage(e) });
  }
}

/** What the software writes for a mailbox, as its owner: the organisation and the owner are read here. */
export const prepareProposalsOf = async (world: Reach, mailbox: AccountRow): Promise<ServerProblem | null> =>
  prepareProposals(world, mailbox, await organizationById(world.db, mailbox.org_id), await memberById(world.db, mailbox.user_id));
