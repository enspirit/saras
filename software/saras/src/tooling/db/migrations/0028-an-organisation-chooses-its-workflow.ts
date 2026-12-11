// An organisation chooses the workflow its threads are shown in (decision 0066): the words of the
// steps and of the moves, out of those saras offers. Every organisation starts with the one it had,
// the two camps. Where a thread stands is kept as it was, by the same keys. A server of the version
// before reads none of this and writes none: it goes on saying the two camps.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE organizations ADD COLUMN workflow TEXT NOT NULL DEFAULT 'camps';
`;

export const anOrganisationChoosesItsWorkflow: Migration = { id: '0028-an-organisation-chooses-its-workflow', sql };
