-- People who are of both organisations, which no row of test/base holds. It runs after the hook
-- of test/base: each is still signed in by the session it gave them, which acts in the
-- organisation they were a member of first.

-- Milo is also a member of Bureau Sud, and otto of Atelier Nord: neither is an administrator
-- there, and each joined after they were a member of their own.
INSERT INTO memberships (user_id, org_id, role)
VALUES (1003, 1002, 'user'),
       (1004, 1001, 'user');

-- Nora, whom Atelier Nord invited, has an account: she is a member of Bureau Sud, with the
-- password everybody has, and signed in by a session under a token the suite knows.
INSERT INTO users (id, email, password_hash, language, name)
SELECT 1005, 'nora@atelier.example', password_hash, 'en', 'Nora New'
  FROM users
 WHERE id = 1004;
INSERT INTO memberships (user_id, org_id, role)
VALUES (1005, 1002, 'user');
INSERT INTO sessions (id, token_hash, user_id, org_id, expires_at)
VALUES ('the-session-row-of-nora', encode(sha256('the-session-of-nora'::bytea), 'hex'), 1005, 1002, now() + interval '1 day');
