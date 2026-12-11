-- What the rows of this seed cannot carry, since a seed is flushed and not
-- written: what the suite must know and the server told once, and what depends
-- on the day the seed is installed. tests/operations/specification/world.yml tells the
-- same tokens, as what the runner knows of the world.

-- The invitation of nora, and milo's link to a new password: a token the suite
-- knows, kept as its hash like any other, and good from now.
UPDATE invitations
   SET token_hash = encode(sha256('the-invitation-of-nora'::bytea), 'hex'),
       expires_at = now() + interval '7 days'
 WHERE email = 'nora@atelier.example';
UPDATE password_resets
   SET token_hash = encode(sha256('the-link-of-milo'::bytea), 'hex'),
       expires_at = now() + interval '1 hour';

-- A session open for each person of the Background, under a token the suite knows, acting in
-- the organisation they are a member of: who calls in a case, and whoever looks on, is signed in
-- by it (the token is kept as its hash, as every token is), and no case pays for a sign-in but those that are one. Open for a day from the moment
-- the seed is installed, which is before each case.
INSERT INTO sessions (id, token_hash, user_id, org_id, expires_at)
SELECT 'the-session-row-of-' || split_part(u.email, '@', 1), encode(sha256(('the-session-of-' || split_part(u.email, '@', 1))::bytea), 'hex'), u.id, m.org_id, now() + interval '1 day'
  FROM users u JOIN memberships m ON m.user_id = u.id
 WHERE u.email IN ('ada@atelier.example', 'ines@atelier.example', 'milo@atelier.example', 'otto@bureau.example');

-- The emails are as recent as on the day they were fetched: the most recent
-- arrives now, and the others keep their distance to it.
UPDATE emails
   SET date = date + (now() - (SELECT max(date) FROM emails));

-- The folders of the mailbox were read from their top when the seed is installed: a fetch of a case
-- reads them forward from their mark, and does not start again from the top because a day passed
-- since the seed was flushed (decision 0061).
UPDATE folder_marks
   SET whole_at = now();

-- The organisations are told apart by age, which the Background makes in the same second: Atelier
-- Nord was made a day before Bureau Sud, as the contest of a mailbox between them assumes. A day
-- before Bureau Sud, not before now: the day after the seed was flushed, now is too late.
UPDATE organizations
   SET created_at = (SELECT created_at FROM organizations WHERE id = 1002) - interval '1 day'
 WHERE id = 1001;

-- Everything made by a case is numbered from 5001 on, in every table: a case
-- starts from the same numbers whatever ran before it.
SELECT setval(format('%I.%I', schemaname, sequencename)::regclass, 5000)
  FROM pg_sequences
 WHERE schemaname = 'public';
