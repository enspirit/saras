// A proposal can be set aside (decision 0053). A member who discards what waits for an email drops
// its draft, and the proposals written for it are no longer put forward: the reply area opens
// empty, and the thread no longer says that the AI wrote a draft. So does a reply sent. They stay
// kept, so that none is prepared again for the email, and one is put forward again when a draft names it.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE proposals ADD COLUMN set_aside_at TIMESTAMPTZ;
`;

export const aProposalCanBeSetAside: Migration = { id: '0023-a-proposal-can-be-set-aside', sql };
