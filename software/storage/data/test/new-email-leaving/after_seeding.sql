-- A new email that is leaving (tests/operations, UndoSendNewEmail, SendNewEmailNow, DeliverNewEmail):
-- what the rows of the base cannot carry, a case being one call. It runs after the hook of test/base.

-- Milo sent an email that answers none, from the shared mailbox: it leaves in an hour, so that no
-- case sees it leave by itself, and carries the Message-ID it will leave with. He wrote it on a board that keeps the
-- conversations about sales: its thread will be one.
-- It is a row of replies that answers no email (decision 0078), numbered apart from the replies of the base.
INSERT INTO replies (id, org_id, user_id, account_id, subject, final_text, final_html, to_json, begins_in, mode, leaves_at, message_id, attributes_json)
SELECT 1901, a.org_id, 1003, a.id, 'Visit of the workshop', '', '<p>Would Thursday suit you?</p>', '["lea@fournil.example"]', 'sort',
       'leaving', now() + interval '1 hour', '<new-email-1001@atelier.example>', '{"1002":{"value":"2"}}'
  FROM accounts a WHERE a.id = 1001;

-- A file waits with it, which he attached before he sent: it leaves with the email.
INSERT INTO files_to_send (id, org_id, user_id, name, type, size, content)
SELECT 1001, n.org_id, n.user_id, 'map.txt', 'text/plain', 5, 'SGVsbG8=' FROM new_emails n WHERE n.id = 1901;
