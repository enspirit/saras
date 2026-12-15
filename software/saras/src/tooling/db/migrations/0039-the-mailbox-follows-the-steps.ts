// The mailbox follows the steps, when its switches say so (decision 0091): a mailbox has three
// switches, off, and the folder an IMAP mailbox archives in; a thread notes the step the mailbox
// last knew it in and when it moved, which a trigger writes at every move, whatever made it. A
// thread that comes back to that step owes nothing. The trigger knows no kind of step: the job
// that hands a move over decides by them (sorting/computations/mirror.ts).
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE accounts ADD COLUMN mirror_read BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE accounts ADD COLUMN mirror_archive BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE accounts ADD COLUMN mirror_back BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE accounts ADD COLUMN archive_folder TEXT;
ALTER TABLE threads ADD COLUMN mirror_from TEXT;
ALTER TABLE threads ADD COLUMN mirror_since TIMESTAMPTZ;
CREATE INDEX threads_owing_their_mailbox ON threads (mirror_since) WHERE mirror_from IS NOT NULL;
CREATE FUNCTION thread_owes_its_mailbox() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.mirror_from := COALESCE(OLD.mirror_from, OLD.status);
    NEW.mirror_since := now();
    IF NEW.mirror_from = NEW.status THEN
      NEW.mirror_from := NULL;
      NEW.mirror_since := NULL;
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER thread_owes_its_mailbox BEFORE UPDATE OF status ON threads
  FOR EACH ROW EXECUTE FUNCTION thread_owes_its_mailbox();
`;

export const theMailboxFollowsTheSteps: Migration = { id: '0039-the-mailbox-follows-the-steps', sql };
