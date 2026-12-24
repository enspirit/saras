-- Conversations merged into one card (tests/operations, MergeThreads, SeparateThread): what the rows of the base cannot carry, a
-- case being one call. It runs after the hook of test/base.

-- The remarks on a contract, solved, were merged into the question about an availability, which is to sort.
UPDATE threads SET status = 'closed', merged_into = 1002 WHERE id = 1003;
UPDATE emails SET thread_ref = 1002, merged_from = 1003 WHERE id = 1003;

-- A second mailbox, shared, where the request to move a call arrived.
INSERT INTO accounts (id, org_id, user_id, shared, kind, email, display_name, config_enc, folder, folder_name, last_sync_at)
SELECT 1003, org_id, user_id, true, kind, 'support@corp.example', 'Atelier Nord', config_enc, folder, folder_name, last_sync_at
  FROM accounts
 WHERE id = 1001;
UPDATE threads SET account_id = 1003 WHERE id = 1005;
UPDATE emails SET account_id = 1003 WHERE id = 1005;
