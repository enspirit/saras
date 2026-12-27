-- Atelier Nord allows AI agents no more: the keys milo gave are kept, and open nothing.
UPDATE organizations SET board_keys = false WHERE id = 1001;
