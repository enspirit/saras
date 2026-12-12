-- A new email being written (tests/operations, the module composing): what the rows of the base
-- cannot carry, a case being one call. It runs after the hook of test/base.

-- Milo is writing an email that answers none, from the shared mailbox: his draft, to sort once it left.
-- It is a row of replies that answers no email (decision 0078), numbered apart from the replies of the base.
INSERT INTO replies (id, org_id, user_id, account_id, subject, final_text, final_html, to_json, begins_in, mode)
SELECT 1901, a.org_id, 1003, a.id, 'Visit of the workshop', '', '<p>Would Thursday suit you?</p>', '["lea@fournil.example"]', 'sort', 'draft'
  FROM accounts a WHERE a.id = 1001;
