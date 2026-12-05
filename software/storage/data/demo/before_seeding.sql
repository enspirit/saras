-- The demo is a slice: one organisation, added to a database that may hold
-- others (`db:apply`). What it replaces is itself: its members go, whom no
-- organisation takes with it, then the organisation, and everything of it with
-- it — its mailbox, emails, prompts, attributes and boards all hang from it
-- and are deleted in cascade.
DELETE FROM users WHERE id IN (SELECT user_id FROM memberships WHERE org_id = 900001);
DELETE FROM organizations WHERE id = 900001;
