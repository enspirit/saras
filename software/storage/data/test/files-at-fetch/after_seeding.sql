-- As test/writes-at-fetch, and the proposals prepared at fetch are filed in the mailbox's
-- drafts, as their owner's reply (automation 'mailbox').
UPDATE organizations SET automation = 'mailbox' WHERE id = 1001;
