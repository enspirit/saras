-- Files that wait to be sent (tests/operations, the files of a reply and of a new email): what the
-- rows of the base cannot carry, a case being one call. It runs after the hook of test/new-email-draft.

-- Milo attached a file to the new email he is writing: it is his, in the organisation he writes in.
INSERT INTO files_to_send (id, org_id, user_id, name, type, size, content)
SELECT 1001, n.org_id, n.user_id, 'map.txt', 'text/plain', 5, 'SGVsbG8=' FROM new_emails n WHERE n.id = 1001;

-- And one to the reply he kept as a draft for 1016: it is the email's, as the draft is.
INSERT INTO files_to_send (id, email_id, name, type, size, content) VALUES (1002, 1016, 'quote.txt', 'text/plain', 5, 'SGVsbG8=');
