// What the review of the switches found (decision 0091). A mailbox a server of the previous version connects says nothing of whether
// saras may change it: no default holds for every kind, so the kind decides where it is not said (`may_change IS NULL`: through
// Google, no; otherwise, yes). And a move a mailbox failed to take waits before it is asked again (`mirror_after`), so that a
// mailbox that refuses does not hold up the others, nor is asked every look of the clock.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE accounts ALTER COLUMN may_change DROP NOT NULL;
ALTER TABLE accounts ALTER COLUMN may_change DROP DEFAULT;
ALTER TABLE threads ADD COLUMN mirror_after TIMESTAMPTZ;
`;

export const theMirrorWaitsAndAsksTheKind: Migration = { id: '0041-the-mirror-waits-and-asks-the-kind', sql };
