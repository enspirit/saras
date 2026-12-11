-- A new email being written (tests/operations, the module composing): what the rows of the base
-- cannot carry, a case being one call. It runs after the hook of test/base.

-- Milo is writing an email that answers none, from the shared mailbox: his draft, to sort once it left.
INSERT INTO new_emails (id, org_id, user_id, account_id, subject, html, to_json)
SELECT 1001, a.org_id, 1003, a.id, 'Visit of the workshop', '<p>Would Thursday suit you?</p>', '["lea@fournil.example"]'
  FROM accounts a WHERE a.id = 1001;
