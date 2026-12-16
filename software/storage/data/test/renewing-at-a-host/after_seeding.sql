-- A mailbox at Google, which no row of test/base holds, and its owner away at Google to give
-- saras access to it again. It runs after the hook of test/base, which opened the sessions.

-- Ada connected a mailbox of her own by signing in at Google: it watches its inbox and was
-- fetched an hour ago. The access saras keeps to it is sealed with the APP_SECRET of
-- software/saras/env/test.env, and is one the mail host of the stack gave (world/mailhost): it
-- opens nothing anywhere else. It ran out, as an access does within the hour: saras has it
-- renewed at the host before it reads the mailbox. She granted reading, drafts and sending, before
-- saras asked to change it as well (decision 0098).
INSERT INTO accounts (id, org_id, user_id, shared, kind, email, display_name, config_enc, folder, folder_name, last_sync_at, fetch_days, unread_only, may_change)
VALUES (2001, 1001, 1001, false, 'google', 'ada.lovelace@gmail.example', '',
        'jZ96QAhbU9YZrRBqjTfIs1OZMByo/78BmmOD9TOJojjUuN8YPTn+3E1iUYAjk6coXmLJQhmQl+hLeyVcf6/X8a913q4EuTdmZShskqg9i7i2+e+KKH+PxvaD9rula1A1vQo/J7GyXGDsK/NyvsUjGig+u1e3/UCaUmp5usLc9tBJhQJeSce5/VJf7Lk7K87rMuhcFs7ovrJ6sN4/eaE=',
        'INBOX', 'Inbox', now() - interval '1 hour', 7, false, false);

-- Her session remembers a sign-in begun at Google to renew that mailbox, under a secret the
-- suite knows (tests/operations/specification/world.yml).
UPDATE sessions SET oauth_state = 'google:the-renewal-at-google-of-ada:personal:2001' WHERE id = 'the-session-row-of-ada';
