// A reply in draft is kept in saras, where a member finishes and sends it: nothing is filed in the
// Drafts folder of a mailbox any more (decision 0045).
//
// The drafts recorded so far were filed in a mailbox, to be finished and sent from a mail client:
// saras cannot tell what became of them, and showing one as a draft still to send would invite a
// member to send it twice. They are forgotten, with what they recorded of their proposal.
//
// An email has one draft at most, which the database holds whichever server is asked; and a reply
// keeps the proposal it started from, for a draft to be resumed with it. A proposal erased past
// retention leaves the reply.
import type { Migration } from '../migrations.ts';

const sql = `
DELETE FROM replies WHERE mode = 'draft';
ALTER TABLE replies ADD COLUMN proposal_id INTEGER REFERENCES proposals(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX replies_one_draft_per_email ON replies (email_id) WHERE mode = 'draft';
`;

export const aDraftWaitsInSaras: Migration = { id: '0021-a-draft-waits-in-saras', sql };
