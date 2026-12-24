// A member merges conversations into one card (decision 0157). The thread of a conversation merged into another is kept, with where
// it stood and its values, and says which thread took it, `merged_into`, one that is itself merged into none; its emails are in that
// thread, and each says which it came with, `merged_from`. `merged_gave` names the attributes it gave the thread that took it a value for.
//
// An email that arrives for a thread that was merged joins the one that took it, whichever server writes it: a trigger says so, and reads
// the thread under a lock a merge waits for, and that waits for a merge. A server of the version before finds the thread by its key as
// ever, and lists none that has no email; until the upgrade is over, the numbers of its menu count the threads merged too.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE threads ADD COLUMN merged_into INTEGER REFERENCES threads(id) ON DELETE CASCADE;
ALTER TABLE threads ADD COLUMN merged_gave TEXT NOT NULL DEFAULT '[]';
ALTER TABLE emails ADD COLUMN merged_from INTEGER REFERENCES threads(id) ON DELETE SET NULL;
CREATE INDEX threads_merged_into ON threads (merged_into) WHERE merged_into IS NOT NULL;
CREATE INDEX emails_merged_from ON emails (merged_from) WHERE merged_from IS NOT NULL;
CREATE FUNCTION email_joins_what_took_its_thread() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE taker INTEGER;
BEGIN
  SELECT t.merged_into INTO taker FROM threads t WHERE t.id = NEW.thread_ref FOR KEY SHARE;
  IF taker IS NOT NULL THEN
    NEW.merged_from := NEW.thread_ref;
    NEW.thread_ref := taker;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER email_joins_what_took_its_thread BEFORE INSERT ON emails
  FOR EACH ROW EXECUTE FUNCTION email_joins_what_took_its_thread();
`;

export const threadsMayBeMerged: Migration = { id: '0058-threads-may-be-merged', sql };
