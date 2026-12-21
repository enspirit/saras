// The keys of the steps say what each step is to the workflow (decision 0131), no longer what was once written in a thread:
// `todo` becomes `ours`, `sent` `waiting`, `none` `closed`, `ignored` `dropped`; `sort` stays. Every place a key is kept is
// rewritten: where a thread stands, where a new email begins, what a line stands in (sorted, as a line keeps it) and gives, what a board filters on, the
// colours of "Stands in". The trigger that tells a mailbox a thread moved is held while threads are rewritten: nothing moved.
// The product owner chose one migration over two releases: a server of the version before does not read the new keys.
import type { Migration } from '../migrations.ts';

/** The new key of `value`, an expression that names an old one or anything else. */
const renamed = (value: string): string =>
  `(CASE ${value} WHEN 'todo' THEN 'ours' WHEN 'sent' THEN 'waiting' WHEN 'none' THEN 'closed' WHEN 'ignored' THEN 'dropped' ELSE ${value} END)`;

/** The JSON array of keys at `path` of `json`, each renamed, in its order. */
const renamedArray = (json: string, path: string): string =>
  `(SELECT COALESCE(jsonb_agg(to_jsonb(${renamed('x')}) ORDER BY i), '[]'::jsonb) FROM jsonb_array_elements_text(${json} #> '${path}') WITH ORDINALITY AS u(x, i))`;

const OLD = `ARRAY['todo', 'sent', 'none', 'ignored']`;

const sql = `
ALTER TABLE threads DISABLE TRIGGER thread_changed_for_its_mailbox;
ALTER TABLE threads DROP CONSTRAINT threads_status_check;
UPDATE threads SET status = ${renamed('status')} WHERE status = ANY(${OLD});
ALTER TABLE threads ADD CONSTRAINT threads_status_check CHECK (status IN ('sort', 'ours', 'waiting', 'closed', 'dropped'));
ALTER TABLE threads ENABLE TRIGGER thread_changed_for_its_mailbox;

UPDATE replies SET begins_in = ${renamed('begins_in')} WHERE begins_in = ANY(${OLD});

UPDATE sorting_lines SET standing_in = ARRAY(SELECT r FROM (SELECT DISTINCT ${renamed('x')} AS r FROM unnest(standing_in) AS u(x)) AS s ORDER BY r COLLATE "C")
 WHERE standing_in && ${OLD};
UPDATE sorting_lines SET gives_json = jsonb_set(gives_json::jsonb, '{status}', to_jsonb(${renamed("gives_json::jsonb ->> 'status'")}))::text
 WHERE gives_json::jsonb ->> 'status' = ANY(${OLD});
UPDATE sorting_lines SET having_json = jsonb_set(having_json::jsonb, '{status}', ${renamedArray('having_json::jsonb', '{status}')})::text
 WHERE jsonb_typeof(having_json::jsonb -> 'status') = 'array';

UPDATE boards SET filter_json = jsonb_set(filter_json::jsonb, '{attributes,status}', ${renamedArray('filter_json::jsonb', '{attributes,status}')})::text
 WHERE jsonb_typeof(filter_json::jsonb #> '{attributes,status}') = 'array';

UPDATE attributes SET values_json = (
  SELECT COALESCE(jsonb_agg(CASE WHEN v ? 'key' THEN jsonb_set(v, '{key}', to_jsonb(${renamed("v ->> 'key'")})) ELSE v END ORDER BY i), '[]'::jsonb)::text
  FROM jsonb_array_elements(values_json::jsonb) WITH ORDINALITY AS u(v, i)
) WHERE key = 'status' AND jsonb_typeof(values_json::jsonb) = 'array';
`;

export const theStepsAreNamedByWhatTheyAre: Migration = { id: '0051-the-steps-are-named-by-what-they-are', sql };
