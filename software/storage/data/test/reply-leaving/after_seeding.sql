-- A reply that is leaving (tests/operations, UndoSendReply, SendReplyNow, DeliverReply): what the
-- rows of the base cannot carry, a case being one call. It runs after the hook of test/base.

-- Milo sent the reply he kept for the email 1016 as a draft: it leaves in an hour, so that no
-- case sees it leave by itself, and carries the Message-ID it will leave with.
UPDATE replies
   SET mode = 'leaving', leaves_at = now() + interval '1 hour', message_id = '<reply-1002@atelier.example>'
 WHERE id = 1002;

-- A file waits with it, which he attached before he sent: it leaves with the reply.
INSERT INTO files_to_send (id, email_id, name, type, size, content) VALUES (1002, 1016, 'quote.txt', 'text/plain', 5, 'SGVsbG8=');
