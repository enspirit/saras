-- The mailbox of the stack is Bureau Sud's, which otto connected and shares: the younger of the
-- two organisations holds it, with the credentials of test/base, which work. Atelier Nord has
-- no mailbox, and nothing was fetched.
UPDATE accounts
   SET org_id = 1002, user_id = 1004, display_name = 'Bureau Sud'
 WHERE id = 1001;
