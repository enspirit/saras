// A rule may ask the mailbox (decision 0098): a line answers a thread that moves, from the steps it
// names to those it names, any where it names none, and asks its mailbox to mark its emails read,
// archive them or put them back; it may ask it only of threads that have values it names, by
// attribute (`having_json`). A thread notes the step its mailbox last knew it in and when it
// moved (a trigger writes it at every move, whatever made it), and when a mailbox that failed is
// asked again; a thread that comes back to that step owes nothing. An IMAP mailbox names the
// folder it archives in. Whether saras may change a mailbox is said when it is connected: where a
// server of the previous version connected it, its kind says (through Google, no).
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_on_event_check;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_on_event_check CHECK (on_event IN ('start', 'reply', 'move'));
ALTER TABLE sorting_lines ADD COLUMN reaching TEXT[];
ALTER TABLE sorting_lines ADD COLUMN asks TEXT[];
ALTER TABLE sorting_lines ADD COLUMN having_json TEXT;
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_reply_stands_somewhere;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_reply_stands_somewhere CHECK (CASE on_event WHEN 'reply' THEN COALESCE(cardinality(standing_in), 0) > 0 WHEN 'start' THEN standing_in IS NULL ELSE true END);
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_move_asks_its_mailbox CHECK (CASE WHEN on_event = 'move' THEN COALESCE(cardinality(asks), 0) > 0 AND asks <@ ARRAY['read', 'archive', 'back'] ELSE asks IS NULL AND reaching IS NULL AND having_json IS NULL END);
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_speak_of_something;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_speak_of_something CHECK (pattern IS NOT NULL OR subject IS NOT NULL OR newsletter OR on_event IN ('reply', 'move'));
DROP INDEX sorting_lines_once;
CREATE UNIQUE INDEX sorting_lines_once ON sorting_lines (org_id, COALESCE(account_id, 0), COALESCE(pattern, ''), COALESCE(subject, ''), newsletter, on_event, COALESCE(standing_in, '{}'), COALESCE(reaching, '{}'), COALESCE(having_json, ''));
ALTER TABLE accounts ADD COLUMN archive_folder TEXT;
ALTER TABLE accounts ADD COLUMN may_change BOOLEAN;
UPDATE accounts SET may_change = false WHERE kind = 'google';
ALTER TABLE threads ADD COLUMN owed_from TEXT;
ALTER TABLE threads ADD COLUMN owed_since TIMESTAMPTZ;
ALTER TABLE threads ADD COLUMN owed_after TIMESTAMPTZ;
CREATE INDEX threads_owing_their_mailbox ON threads (owed_since) WHERE owed_from IS NOT NULL;
CREATE FUNCTION thread_owes_its_mailbox() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.owed_from := COALESCE(OLD.owed_from, OLD.status);
    NEW.owed_since := now();
    IF NEW.owed_from = NEW.status THEN
      NEW.owed_from := NULL;
      NEW.owed_since := NULL;
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER thread_owes_its_mailbox BEFORE UPDATE OF status ON threads
  FOR EACH ROW EXECUTE FUNCTION thread_owes_its_mailbox();
`;

export const aRuleMayAskTheMailbox: Migration = { id: '0041-a-rule-may-ask-the-mailbox', sql };
