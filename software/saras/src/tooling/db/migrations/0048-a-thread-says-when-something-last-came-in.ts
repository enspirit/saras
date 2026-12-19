// A thread says when something last came into it (decision 0116): of its emails, the latest moment one both was dated and was kept
// by saras, which is what a change since a moment is (decision 0085). The menu counts what changed on every board from it, with
// the threads alone and no email read. The database keeps it, whichever server writes an email: a server of the version before
// writes emails as it did, and the column follows.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE threads ADD COLUMN came_at TIMESTAMPTZ;
UPDATE threads t SET came_at = (SELECT max(LEAST(y.date, y.created_at)) FROM emails y WHERE y.thread_ref = t.id);
CREATE INDEX threads_came_at ON threads (account_id, came_at);
CREATE FUNCTION thread_came_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE threads t SET came_at = (SELECT max(LEAST(y.date, y.created_at)) FROM emails y WHERE y.thread_ref = t.id)
   WHERE t.id IN (CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE NEW.thread_ref END, CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE OLD.thread_ref END);
  RETURN NULL;
END $$;
CREATE TRIGGER thread_came_at AFTER INSERT OR DELETE OR UPDATE OF date, created_at, thread_ref ON emails
  FOR EACH ROW EXECUTE FUNCTION thread_came_at();
`;

export const aThreadSaysWhenSomethingLastCameIn: Migration = { id: '0048-a-thread-says-when-something-last-came-in', sql };
