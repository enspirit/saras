// A board may be of no organisation: it is then its owner's alone, and shows them the emails of
// every organisation they are a member of. Such a board is never shared, which the database
// holds. The version before this one sees no such board, since it asks for those of an
// organisation, and makes none.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE boards ALTER COLUMN org_id DROP NOT NULL;
ALTER TABLE boards ADD CONSTRAINT a_board_of_no_organisation_is_personal CHECK (org_id IS NOT NULL OR NOT shared);
`;

export const aBoardOfNoOrganisation: Migration = { id: '0013-a-board-of-no-organisation', sql };
