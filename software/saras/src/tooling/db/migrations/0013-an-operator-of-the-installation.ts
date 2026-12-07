// Some people operate the installation, and see its figures on the administration page: an
// operator is marked in the database, `users.operator`, and nowhere else. The column defaults
// to no one, so the version before this one, which does not read it, is unaffected.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE users ADD COLUMN operator BOOLEAN NOT NULL DEFAULT false;
`;

export const anOperatorOfTheInstallation: Migration = { id: '0013-an-operator-of-the-installation', sql };
