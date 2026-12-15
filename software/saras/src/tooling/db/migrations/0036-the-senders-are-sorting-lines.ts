// The senders become the sorting lines (decision 0088): the table is renamed, and the rule a thread
// says put it where it stands, or gave it a value, is named `sorting`. A server of the version
// before still reads and writes `sender_lines`, a view of the table that a later migration drops;
// during the upgrade it does not tell what the rule gave as a rule's, nor take it back with Undo.
// What it marks `senders` meanwhile is renamed again by the migration that drops the view.
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sender_lines RENAME TO sorting_lines;
ALTER INDEX sender_lines_pkey RENAME TO sorting_lines_pkey;
ALTER INDEX sender_lines_once RENAME TO sorting_lines_once;
ALTER INDEX sender_lines_by_domain RENAME TO sorting_lines_by_domain;
ALTER SEQUENCE sender_lines_id_seq RENAME TO sorting_lines_id_seq;
CREATE VIEW sender_lines AS SELECT * FROM sorting_lines;
UPDATE threads SET status_rule = 'sorting' WHERE status_rule = 'senders';
UPDATE threads t SET attributes_json = (
  SELECT jsonb_object_agg(k, CASE WHEN v->>'rule' = 'senders' THEN jsonb_set(v, '{rule}', '"sorting"') ELSE v END)
  FROM jsonb_each(t.attributes_json::jsonb) AS e(k, v)
)::text WHERE t.attributes_json LIKE '%"senders"%';
`;

export const theSendersAreSortingLines: Migration = { id: '0036-the-senders-are-sorting-lines', sql };
