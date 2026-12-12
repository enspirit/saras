// Migration 0032 (decision 0078): the new emails a database holds become rows of `replies` that answer no email, as they were
// written, and `new_emails` is the view of them. Held here until every deployment applied it (migrations.test.ts says why).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { migrate } from '../../src/tooling/db/migrate.ts';
import { MIGRATIONS } from '../../src/tooling/db/migrations.ts';
import { testDatabase } from '../support/database.ts';

const LAST_BEFORE = MIGRATIONS.findIndex((migration) => migration.id.startsWith('0032-'));

const PLANTED = `
INSERT INTO organizations (id, name) VALUES (1, 'Acme');
INSERT INTO users (id, email, password_hash) VALUES (1, 'alice@acme.example', 'x');
INSERT INTO accounts (id, org_id, user_id, email, kind, config_enc) VALUES (1, 1, 1, 'me@acme.example', 'imap', '');
INSERT INTO new_emails (org_id, user_id, account_id, subject, html, to_json, bcc_json, status, attributes_json, mode, leaves_at, message_id)
  VALUES (1, 1, 1, 'Visit', '<p>Thursday?</p>', '["lea@fournil.example"]', '["direction@acme.example"]', 'todo', '{"7":{"value":"2"}}', 'leaving', now() + interval '1 hour', '<m@acme.example>');
`;

test('a new email kept before the migration is a row of replies after it, as it was written, and is read as before', async () => {
  const { db, drop } = await testDatabase('new');
  try {
    await migrate(db, MIGRATIONS.slice(0, LAST_BEFORE));
    for (const statement of PLANTED.split(';\n').filter((one) => one.trim())) await db.run(statement);
    await migrate(db, MIGRATIONS);
    const kind = await db.one<{ relkind: string }>(`SELECT relkind FROM pg_class WHERE relname = 'new_emails'`);
    assert.equal(kind?.relkind, 'v');
    const read = await db.one<Record<string, unknown>>('SELECT subject, html, to_json, bcc_json, status, attributes_json, mode, message_id FROM new_emails');
    assert.deepEqual(read, { subject: 'Visit', html: '<p>Thursday?</p>', to_json: '["lea@fournil.example"]', bcc_json: '["direction@acme.example"]', status: 'todo', attributes_json: '{"7":{"value":"2"}}', mode: 'leaving', message_id: '<m@acme.example>' });
    const kept = await db.one<Record<string, unknown>>('SELECT email_id, org_id, user_id, account_id, begins_in, leaves_at IS NOT NULL AS leaves FROM replies');
    assert.deepEqual(kept, { email_id: null, org_id: 1, user_id: 1, account_id: 1, begins_in: 'todo', leaves: true });
  } finally {
    await drop();
  }
});
