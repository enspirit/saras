-- Atelier Nord chose that the AI never writes (decision 0087): it asks the AI nothing, though the
-- stack may hold a key of the server's.
UPDATE organizations SET automation = 'never' WHERE id = 1001;
