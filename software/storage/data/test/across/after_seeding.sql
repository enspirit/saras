-- What a person of two organisations looks across. It runs after the hooks of test/in-several and
-- test/last-in-the-other: milo is a member of both, the session the suite knows of him acts in
-- Atelier Nord, and he signs in to Bureau Sud on another browser.

-- Bureau Sud has a mailbox of its own, which otto connected and shares. It watches no folder,
-- and nothing fetches it: what it holds is planted below. Its access is that of the mailbox of
-- the stack, which no case opens under this address.
INSERT INTO accounts (id, org_id, user_id, shared, kind, email, display_name, config_enc)
SELECT 1002, 1002, 1004, true, kind, 'contact@bureau.example', 'Bureau Sud', config_enc
  FROM accounts
 WHERE id = 1001;

-- Two emails in it, to handle, with no value for any attribute: 1021 is more recent than every
-- email to handle of Atelier Nord, and 1022 older than every email there is.
INSERT INTO emails (id, account_id, folder, provider_id, message_id, thread_id, refs, from_name, from_addr, reply_to,
                    to_json, cc_json, subject, date, body_text, attachments_json, status, triage_source, triage_reason,
                    attributes_json, headers_json, body_html)
SELECT e.id + 20, 1002, e.folder, e.provider_id, e.message_id, e.thread_id, e.refs, e.from_name, e.from_addr, e.reply_to,
       '[{"name":"","address":"contact@bureau.example"}]', e.cc_json, e.subject,
       CASE e.id WHEN 1001 THEN (SELECT date + interval '30 minutes' FROM emails WHERE id = 1014)
                 ELSE (SELECT min(date) - interval '1 day' FROM emails) END,
       e.body_text, e.attachments_json, 'needs_reply', 'none', '', '{}', e.headers_json, ''
  FROM emails e
 WHERE e.id IN (1001, 1002);

-- A board of milo's that is of no organisation: what is to handle, wherever it arrived.
INSERT INTO boards (id, org_id, user_id, shared, name, filter_json)
VALUES (1005, NULL, 1003, false, 'To handle everywhere', '{"attributes":{"status":["todo"]}}');
