-- Files that wait to be sent (tests/operations, the files of a reply and of a new email): what the
-- rows of the base cannot carry, a case being one call. It runs after the hook of test/new-email-draft.

-- Milo attached a file to the new email he is writing: its draft holds it.
INSERT INTO files_to_send (id, reply_id, name, type, size, content) VALUES (1001, 1901, 'map.txt', 'text/plain', 5, 'SGVsbG8=');

-- And one to the reply he kept as a draft for 1016: that draft holds it.
INSERT INTO files_to_send (id, reply_id, name, type, size, content) VALUES (1002, 1002, 'quote.txt', 'text/plain', 5, 'SGVsbG8=');
