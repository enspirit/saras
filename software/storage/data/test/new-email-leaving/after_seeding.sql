-- A new email that is leaving (tests/operations, UndoSendNewEmail, SendNewEmailNow, DeliverNewEmail):
-- what the rows of the base cannot carry, a case being one call. It runs after the hook of test/base.

-- Milo sent an email that answers none, from the shared mailbox: it leaves in an hour, so that no
-- case sees it leave by itself, and carries the Message-ID it will leave with.
INSERT INTO new_emails (id, org_id, user_id, account_id, subject, html, to_json, mode, leaves_at, message_id)
SELECT 1001, a.org_id, 1003, a.id, 'Visit of the workshop', '<p>Would Thursday suit you?</p>', '["lea@fournil.example"]',
       'leaving', now() + interval '1 hour', '<new-email-1001@atelier.example>'
  FROM accounts a WHERE a.id = 1001;
