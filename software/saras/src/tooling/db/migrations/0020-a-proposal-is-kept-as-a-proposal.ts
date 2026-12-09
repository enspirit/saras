// What the AI writes for an email was kept in a table named `drafts`, and an organisation that had
// it written at fetch said `draft`: the names of a time when a proposal was the only thing called a
// draft. A reply a member keeps unsent is a draft too, and the two were one word (decision 0045).
// The table is `proposals`, with what Postgres named after it, and the organisation says `fetch`.
//
// An organisation that had its proposals filed in the Drafts folder of the mailbox (`mailbox`) has
// them written at fetch as the others: saras files nothing in a mailbox any more.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE drafts RENAME TO proposals;
ALTER SEQUENCE drafts_id_seq RENAME TO proposals_id_seq;
ALTER INDEX drafts_pkey RENAME TO proposals_pkey;
ALTER INDEX drafts_of_email RENAME TO proposals_of_email;
ALTER TABLE proposals RENAME CONSTRAINT drafts_email_id_fkey TO proposals_email_id_fkey;
ALTER TABLE proposals RENAME CONSTRAINT drafts_prompt_id_fkey TO proposals_prompt_id_fkey;
UPDATE organizations SET automation = 'fetch' WHERE automation IN ('draft', 'mailbox');
`;

export const aProposalIsKeptAsAProposal: Migration = { id: '0020-a-proposal-is-kept-as-a-proposal', sql };
