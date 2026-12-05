-- What the software's own jobs are asked to do (tests/operations, the software agent): what the
-- rows of the base cannot carry, since it is the same for every case that starts from it. It runs
-- after the hook of test/base, which rebases the dates of the emails on the day of the seed.

-- Two sessions of milo: one past its date, one that is still open. Nothing signs in with them:
-- the suite sees them in the database only.
INSERT INTO sessions (id, user_id, org_id, expires_at)
VALUES ('expired-one', 1003, 1001, now() - interval '1 hour'),
       ('live-one', 1003, 1001, now() + interval '1 day');

-- The email 1001 was kept since 40 days: past the retention period of the stack (30 days),
-- so that the software's job erases its text.
UPDATE emails SET date = now() - interval '40 days' WHERE id = 1001;
