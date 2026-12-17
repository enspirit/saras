// A rule may ask the mailbox (decisions 0098 to 0100). A line also answers a thread that stays in the steps it names for the days
// it says (`stay`, decision 0099), and gives it what a sorting line gives. And a line may be a case of what becomes of the emails
// in their mailbox (`in`, decision 0100): it names the steps a thread stands in, for how many days if it says, the values it has
// (`having_json`), and one effect: read, archived, deleted. A thread notes since when it stands where it does and when the lines on
// a stay last read it; what its mailbox was last told of its emails, and when; and since when it has something to be told, which
// a trigger writes when its step or its values change, and which a thread that starts has from the start. A line notes when it was
// written. An IMAP mailbox names the folder it archives in. Whether saras may change a mailbox is said when it is connected: where
// a server of the previous version connected it, its kind says (through Google, no). An organisation says whether what it archived
// is put back when no case holds any more: it is, until it says otherwise.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_on_event_check;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_on_event_check CHECK (on_event IN ('start', 'reply', 'stay', 'in'));
ALTER TABLE sorting_lines ADD COLUMN effect TEXT CHECK (effect IN ('read', 'archive', 'delete'));
ALTER TABLE sorting_lines ADD COLUMN having_json TEXT;
ALTER TABLE sorting_lines ADD COLUMN after_days INT CHECK (after_days BETWEEN 1 AND 365);
ALTER TABLE sorting_lines ADD COLUMN written_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_reply_stands_somewhere;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_reply_stands_somewhere CHECK ((on_event = 'start') = (standing_in IS NULL) AND (standing_in IS NULL OR cardinality(standing_in) > 0));
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_in_the_mailbox CHECK ((on_event = 'in') = (effect IS NOT NULL) AND (effect IS NULL OR gives_json = '{}'));
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_say_how_long CHECK (CASE on_event WHEN 'stay' THEN after_days IS NOT NULL WHEN 'in' THEN true ELSE after_days IS NULL END);
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_values_of_what_stands CHECK (having_json IS NULL OR on_event IN ('stay', 'in'));
ALTER TABLE sorting_lines DROP CONSTRAINT sorting_lines_speak_of_something;
ALTER TABLE sorting_lines ADD CONSTRAINT sorting_lines_speak_of_something CHECK (pattern IS NOT NULL OR subject IS NOT NULL OR newsletter OR on_event <> 'start');
DROP INDEX sorting_lines_once;
CREATE UNIQUE INDEX sorting_lines_once ON sorting_lines (org_id, COALESCE(account_id, 0), COALESCE(pattern, ''), COALESCE(subject, ''), newsletter, on_event, COALESCE(standing_in, '{}'), COALESCE(having_json, ''), COALESCE(after_days, 0), COALESCE(effect, ''));
ALTER TABLE organizations ADD COLUMN archive_one_way BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE accounts ADD COLUMN archive_folder TEXT;
ALTER TABLE accounts ADD COLUMN may_change BOOLEAN;
UPDATE accounts SET may_change = false WHERE kind = 'google';
ALTER TABLE threads ADD COLUMN stood_since TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE threads ADD COLUMN stay_seen TIMESTAMPTZ;
ALTER TABLE threads ADD COLUMN told_read BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE threads ADD COLUMN told_place TEXT CHECK (told_place IN ('archive', 'bin'));
ALTER TABLE threads ADD COLUMN told_at TIMESTAMPTZ;
ALTER TABLE threads ADD COLUMN tell_since TIMESTAMPTZ;
ALTER TABLE threads ALTER COLUMN tell_since SET DEFAULT now();
ALTER TABLE threads ADD COLUMN tell_after TIMESTAMPTZ;
CREATE INDEX threads_to_tell_their_mailbox ON threads (tell_since) WHERE tell_since IS NOT NULL;
CREATE INDEX threads_standing_since ON threads (account_id, status, stood_since);
CREATE FUNCTION thread_changed_for_its_mailbox() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.stood_since := now();
    NEW.stay_seen := NULL;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status OR NEW.attributes_json IS DISTINCT FROM OLD.attributes_json THEN
    NEW.tell_since := now();
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER thread_changed_for_its_mailbox BEFORE UPDATE OF status, attributes_json ON threads
  FOR EACH ROW EXECUTE FUNCTION thread_changed_for_its_mailbox();
`;

export const aRuleMayAskTheMailbox: Migration = { id: '0041-a-rule-may-ask-the-mailbox', sql };
