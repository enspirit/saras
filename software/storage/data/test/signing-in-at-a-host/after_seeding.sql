-- Two members away at a mail host, signing in there to connect a mailbox: what BeginHostSignIn
-- leaves, and no row of test/base holds. It runs after the hook of test/base, which opened the
-- sessions.

-- The session of ada remembers a sign-in begun at Google, for a personal mailbox, under a secret
-- the suite knows (tests/operations/specification/world.yml); that of ines, an administrator
-- too, remembers one of her own, begun for a mailbox shared with every member.
UPDATE sessions SET oauth_state = 'google:the-sign-in-at-google-of-ada:personal' WHERE id = 'the-session-row-of-ada';
UPDATE sessions SET oauth_state = 'google:the-sign-in-at-google-of-ines:shared' WHERE id = 'the-session-row-of-ines';
