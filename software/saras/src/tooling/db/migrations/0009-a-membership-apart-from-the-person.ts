// A person and their membership of an organisation are two things: the membership says in
// which organisation and with which role, and a session says which organisation it acts in.
// Each person has one membership, the one `users` said, and each session acts in it: nothing
// changes for a member. It is what lets a person have several later.
//
// The version before this one still reads and writes `users.org_id` and `users.role`, and opens
// sessions that name no organisation. So this version keeps writing those two columns, a
// trigger gives every row of `users` the one membership it says, and a session without an
// organisation is taken to act in the person's only one. The columns and the trigger go in a
// later migration, once no server of that version is left.
import type { Migration } from '../migrations.ts';

const sql = `
CREATE TABLE memberships (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin','user')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, org_id)
);
CREATE INDEX memberships_org ON memberships (org_id);
INSERT INTO memberships (user_id, org_id, role, created_at)
  SELECT id, org_id, role, created_at FROM users WHERE org_id IS NOT NULL;

ALTER TABLE sessions ADD COLUMN org_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE;
UPDATE sessions SET org_id = (SELECT u.org_id FROM users u WHERE u.id = sessions.user_id);

CREATE FUNCTION membership_follows_user() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM memberships WHERE user_id = NEW.id AND org_id IS DISTINCT FROM NEW.org_id;
  IF NEW.org_id IS NOT NULL THEN
    INSERT INTO memberships (user_id, org_id, role, created_at) VALUES (NEW.id, NEW.org_id, NEW.role, NEW.created_at)
      ON CONFLICT (user_id, org_id) DO UPDATE SET role = EXCLUDED.role;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER membership_follows_user AFTER INSERT OR UPDATE OF org_id, role ON users
  FOR EACH ROW EXECUTE FUNCTION membership_follows_user();
`;

export const aMembershipApartFromThePerson: Migration = { id: '0009-a-membership-apart-from-the-person', sql };
