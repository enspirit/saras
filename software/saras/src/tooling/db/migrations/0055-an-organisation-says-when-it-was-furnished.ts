// An organisation says when it was last furnished (decision 0143): for a few days after, its administrator may reset it with a
// confirmation alone, from the tip the board shows them. None, for every organisation there is, and after a reset: a server of
// the version before neither reads nor writes it.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE organizations ADD COLUMN furnished_at TIMESTAMPTZ;
`;

export const anOrganisationSaysWhenItWasFurnished: Migration = { id: '0055-an-organisation-says-when-it-was-furnished', sql };
