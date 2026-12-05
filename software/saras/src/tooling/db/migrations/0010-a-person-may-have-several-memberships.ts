import type { Migration } from '../migrations.ts';

// A person may come to have several memberships, which `users.org_id` and `users.role` cannot
// say: they say one. Until those columns go they say the oldest, for a server of the version
// before, which reads them. What the database does of a row of `users` changes accordingly:
// a person made there gets the membership it says, and a role written there is the role of
// that membership; a membership is never taken away from here any more. The server keeps the
// two columns in step where it changes a membership (decision 0033).
export const aPersonMayHaveSeveralMemberships: Migration = {
  id: '0010-a-person-may-have-several-memberships',
  sql: `
CREATE OR REPLACE FUNCTION membership_follows_user() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO memberships (user_id, org_id, role, created_at) VALUES (NEW.id, NEW.org_id, NEW.role, NEW.created_at)
      ON CONFLICT (user_id, org_id) DO NOTHING;
  ELSE
    UPDATE memberships SET role = NEW.role WHERE user_id = NEW.id AND org_id = NEW.org_id AND role <> NEW.role;
  END IF;
  RETURN NEW;
END $$;
`,
};
