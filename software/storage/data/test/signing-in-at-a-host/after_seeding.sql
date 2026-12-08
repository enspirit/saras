-- A member away at a mail host, signing in there to connect a mailbox: what BeginHostSignIn
-- leaves, and no row of test/base holds. It runs after the hook of test/base, which opened the
-- sessions.

-- The session of ada remembers a sign-in begun at Google, for a personal mailbox, under a secret
-- the suite knows (tests/operations/specification/world.yml); that of ines remembers one of her
-- own, which nothing here answers.
UPDATE sessions SET oauth_state = 'google:the-sign-in-at-google-of-ada:personal' WHERE id = 'the-session-row-of-ada';
UPDATE sessions SET oauth_state = 'google:the-sign-in-at-google-of-ines:personal' WHERE id = 'the-session-row-of-ines';
