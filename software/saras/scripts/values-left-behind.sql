-- psql -f scripts/values-left-behind.sql — the conversations whose value of an attribute is none of
-- its values, counted by organisation, attribute and value. It changes nothing and says numbers
-- only: nothing of a mail, nobody's address.
--
-- "removed": the value was removed from the attribute, and the conversation kept it, unseen, as it
-- keeps the value of an attribute deleted (decision 0152). "unknown": the attribute never had it as
-- it is kept now, which is what an edit did before 0152, when it numbered the values again: the
-- conversations of the values after one removed had moved onto the next value, and those of the
-- last one were left with a number nobody has. The ones moved cannot be told from the data; an
-- "unknown" value says that the attribute was edited so, and which.
WITH held AS (
  SELECT a.org_id, at.id AS attribute, t.attributes_json::jsonb -> at.id::text ->> 'value' AS value
  FROM threads t
  JOIN accounts a ON a.id = t.account_id
  JOIN attributes at ON at.org_id = a.org_id AND at.key IS NULL AND at.kind = 'choice'
  WHERE t.attributes_json::jsonb ? at.id::text
), kept AS (
  SELECT at.id AS attribute, v ->> 'key' AS value, v ? 'gone' AS gone
  FROM attributes at, jsonb_array_elements(at.values_json::jsonb) AS v
  WHERE at.key IS NULL
)
SELECT h.org_id AS organisation, h.attribute, h.value, CASE WHEN k.gone THEN 'removed' ELSE 'unknown' END AS "value is", count(*)::int AS conversations
FROM held h
LEFT JOIN kept k ON k.attribute = h.attribute AND k.value = h.value
WHERE k.value IS NULL OR k.gone
GROUP BY 1, 2, 3, 4
ORDER BY 1, 2, 3;
