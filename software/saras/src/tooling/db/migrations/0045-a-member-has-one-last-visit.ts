// A member has one last visit in an organisation, whichever board they look at (decision 0104): when
// they last looked (`looked_at`, which 0032 added and 0033 stopped reading), and when the visit before
// that one ended. Each takes the look of the place they looked at most recently. The looks by place
// (0033) stay for a server of the version before, which goes on writing them, unread by this one: the
// column goes once no such server runs.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE memberships ADD COLUMN visit_ended_at TIMESTAMPTZ;
UPDATE memberships m SET looked_at = (latest.look->>'at')::timestamptz, visit_ended_at = (latest.look->>'since')::timestamptz
  FROM (SELECT DISTINCT ON (user_id, org_id) user_id, org_id, place.value AS look
          FROM memberships, jsonb_each(looks_json::jsonb) AS place
         ORDER BY user_id, org_id, place.value->>'at' DESC) latest
 WHERE m.user_id = latest.user_id AND m.org_id = latest.org_id;
`;

export const aMemberHasOneLastVisit: Migration = { id: '0045-a-member-has-one-last-visit', sql };
