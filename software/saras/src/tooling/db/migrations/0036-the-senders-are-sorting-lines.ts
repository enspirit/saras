// The senders become the sorting lines (decision 0088): the table is renamed, and the rule a thread
// says put it where it stands, or gave it a value, is named `sorting`. Nothing is kept for a server
// of the version before, which fails to read the lines until the upgrade is over (decision 0088).
import type { Migration } from '../migrations.ts';

const sql = `
ALTER TABLE sender_lines RENAME TO sorting_lines;
ALTER INDEX sender_lines_pkey RENAME TO sorting_lines_pkey;
ALTER INDEX sender_lines_once RENAME TO sorting_lines_once;
ALTER INDEX sender_lines_by_domain RENAME TO sorting_lines_by_domain;
ALTER SEQUENCE sender_lines_id_seq RENAME TO sorting_lines_id_seq;
UPDATE threads SET status_rule = 'sorting' WHERE status_rule = 'senders';
UPDATE threads t SET attributes_json = (
  SELECT jsonb_object_agg(k, CASE WHEN v->>'rule' = 'senders' THEN jsonb_set(v, '{rule}', '"sorting"') ELSE v END)
  FROM jsonb_each(t.attributes_json::jsonb) AS e(k, v)
)::text WHERE t.attributes_json LIKE '%"senders"%';
`;

export const theSendersAreSortingLines: Migration = { id: '0036-the-senders-are-sorting-lines', sql };
