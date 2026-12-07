// PrepareProposals — the software writes a proposal for each email to handle that has none. It is
// performed by the software, never by a person: a fetch triggers it when the organisation writes at
// fetch, and a member's request asks for it at any time (request-proposals.ts).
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
import { buildPromptMessages } from './computations/llm-prompts.ts';
import { llmSettings } from '../settings/computations/key-in-force.ts';
import { problem } from '../../tooling/messages.ts';
import type { ServerProblem } from '../../tooling/messages.ts';
import { rowToEmail } from '../emails/computations/emails.ts';
import type { EmailRow } from '../model/email.ts';
import type { AccountRow } from '../model/mailbox.ts';
import type { UserRow } from '../model/member.ts';
import type { OrganizationRow } from '../model/organization.ts';
import { promptToPrepareWith } from './computations/replying.ts';
import { operation } from '../operation.ts';
import type { Sql } from '../../tooling/db.ts';
import { emailsAwaitingProposal } from '../emails/state/emails.ts';
import { mailboxKept } from '../mailboxes/state/mailboxes.ts';
import { memberById, organizationById } from '../access/state/members.ts';
import { valuesOf } from '../prompts/computations/prompt-affinity.ts';
import { lessonsFor, promptsWithAffinity } from '../prompts/state/prompts.ts';
import type { UntransactedReach } from '../world.ts';
import { fileProposalAsDraft } from './file-proposal-as-draft.ts';
import { writeProposal } from './proposal.ts';

/** A full folder is not drafted in one go. */
const MAX_PREPARED = 10;

/** As whom the software writes for a mailbox: its owner, in its organisation. */
export interface Owner {
  organization: OrganizationRow;
  owner: UserRow;
}

export const asOwnerOf = async (db: Sql, mailbox: AccountRow): Promise<Owner> => ({ organization: await organizationById(db, mailbox.org_id), owner: await memberById(db, mailbox.user_id) });

/** What every email of a run is written with: the organisation's prompts, and the key and model in force for it. */
interface Means {
  prompts: Awaited<ReturnType<typeof promptsWithAffinity>>;
  settings: { apiKey: string; model: string };
}

/** One email: the AI writes its proposal, which is kept, then filed when the organisation files them. Each is kept on its own: what was written before a failure stays. */
async function prepareOne(world: UntransactedReach, mailbox: AccountRow, { organization, owner }: Owner, { prompts, settings }: Means, row: EmailRow): Promise<void> {
  const email = rowToEmail(row);
  const prompt = promptToPrepareWith(prompts, valuesOf({ status: row.status, attributes: JSON.parse(row.attributes_json) }))!;
  const lessons = await world.db.transaction((tx) => lessonsFor(tx, prompt.id, owner.id));
  const messages = buildPromptMessages({ email, prompt: { systemPrompt: prompt.system_prompt }, ownAddress: mailbox.email, signature: owner.signature, lessons, html: '' });
  const proposal = await writeProposal(world, { emailId: row.id, action: 'prompt', promptId: prompt.id, messages, ...settings });
  if (organization.automation === 'mailbox') await fileProposalAsDraft(world, mailbox, owner, email, proposal);
}

/** What the software writes for a mailbox, as its owner. Returns what went wrong, if anything: a fetch records it on the mailbox. */
export async function prepareAs(world: UntransactedReach, mailbox: AccountRow, as: Owner): Promise<ServerProblem | null> {
  const settings = llmSettings(as.organization, world);
  const prompts = await world.db.transaction((tx) => promptsWithAffinity(tx, as.organization.id));
  if (!settings.apiKey || !prompts.length) return null;
  try {
    const awaiting = await world.db.transaction((tx) => emailsAwaitingProposal(tx, mailbox.id, MAX_PREPARED));
    for (const row of awaiting) await prepareOne(world, mailbox, as, { prompts, settings }, row);
    return null;
  } catch (e) {
    return e instanceof LlmError ? e.problem : problem('sync.prepareFailed', { detail: errorMessage(e) });
  }
}

/** The same, the owner being read first: what a member's request shares with the software's. */
export const prepareFor = async (world: UntransactedReach, mailbox: AccountRow): Promise<ServerProblem | null> =>
  prepareAs(world, mailbox, await world.db.transaction((tx) => asOwnerOf(tx, mailbox)));

/** Asked by the software with its token: the mailbox of this number, of whatever organisation. */
export const prepareProposals = operation({
  name: 'PrepareProposals',
  transactionPolicy: 'within_call',
  call: async (world, mailboxId: unknown): Promise<ServerProblem | null> => prepareFor(world, await world.db.transaction((tx) => mailboxKept(tx, mailboxId))),
});
