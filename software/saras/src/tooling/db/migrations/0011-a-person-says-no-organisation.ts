// A person no longer says an organisation nor a role: their memberships do, and they may have
// several. `users.org_id` and `users.role` go, with the trigger that gave every row of `users`
// the membership it said; a session always names the organisation it acts in, and one that
// named none acts in the oldest of its person's.
//
// The version before this one reads neither column, and writes both where it makes a person:
// CreateOrganization and AcceptInvitation fail there for as long as a server of that version
// runs on this schema, and nothing else of it does (decision 0034).
import type { Migration } from '../migrations.ts';

const sql = `
DROP TRIGGER membership_follows_user ON users;
DROP FUNCTION membership_follows_user();

UPDATE sessions s SET org_id = (SELECT m.org_id FROM memberships m WHERE m.user_id = s.user_id ORDER BY m.created_at, m.org_id LIMIT 1)
  WHERE s.org_id IS NULL;
DELETE FROM sessions WHERE org_id IS NULL;
ALTER TABLE sessions ALTER COLUMN org_id SET NOT NULL;

ALTER TABLE users DROP COLUMN org_id;
ALTER TABLE users DROP COLUMN role;
`;

export const aPersonSaysNoOrganisation: Migration = { id: '0011-a-person-says-no-organisation', sql };
