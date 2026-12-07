// What an organisation decided of a pre-configured attribute ("Stands in": how it is decided, the
// colours of its values) is kept once. Nothing held it: two administrators who edited it at the
// same moment each found none and each kept one, and the server read the first ever after,
// whatever was edited since. Where there are several, the first is kept: it is the one the
// server reads, so nothing a member sees changes. The organisation's own attributes have no key
// and are not concerned.
//
// The version before this one forgets the row and keeps another: it works on the index as it
// did, and is refused by it only where it would have kept a second one.
import type { Migration } from '../migrations.ts';

const sql = `
DELETE FROM attributes a USING attributes first WHERE a.key IS NOT NULL AND first.org_id = a.org_id AND first.key = a.key AND first.id < a.id;
CREATE UNIQUE INDEX attributes_pre_configured ON attributes (org_id, key) WHERE key IS NOT NULL;
`;

export const aPreConfiguredAttributeIsKeptOnce: Migration = { id: '0016-a-pre-configured-attribute-is-kept-once', sql };
