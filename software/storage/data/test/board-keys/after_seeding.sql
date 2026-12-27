-- Atelier Nord allows AI agents, and milo gave three of them a key, each under a secret the suite knows
-- (tests/operations/specification/world.yml), kept as its hash like any other: one that opens the shared board Billing and lets its
-- agent set the priority; one to the same board, which expired yesterday; and one to his own board, which keeps other conversations
-- since than when he gave it.
UPDATE organizations SET board_keys = true WHERE id = 1001;
INSERT INTO board_keys (id, org_id, user_id, board_id, name, token_hash, filter_json, settable_json, expires_at)
SELECT g.id, 1001, 1003, b.id, g.name, encode(sha256(g.secret::bytea), 'hex'), CASE WHEN g.changed THEN '{}' ELSE b.filter_json END, g.settable, now() + g.left_to_it
  FROM (VALUES (1001, 1001, 'Claude Code', 'the-key-of-milo-to-billing', '["1001"]', interval '30 days', false),
               (1002, 1001, 'A script', 'the-key-of-milo-that-expired', '[]', interval '-1 day', false),
               (1003, 1003, 'Another agent', 'the-key-of-milo-that-is-paused', '[]', interval '30 days', true))
       AS g (id, board, name, secret, settable, left_to_it, changed)
  JOIN boards b ON b.id = g.board;
