// What a database kept before a draft waited in saras becomes (migrations 0020 and 0021): the
// proposals are kept as proposals, an organisation that had them filed in its mailbox has them
// written at fetch, and the drafts filed in a mailbox are forgotten, the replies sent staying.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Db } from '../../src/tooling/db.ts';
import { migrate } from '../../src/tooling/db/migrate.ts';
import { MIGRATIONS } from '../../src/tooling/db/migrations.ts';
import { testDatabase } from '../support/database.ts';

const BEFORE = MIGRATIONS.findIndex((migration) => migration.id === '0020-a-proposal-is-kept-as-a-proposal');

const one = async (db: Db, sql: string, values: unknown[] = []): Promise<number> => (await db.one<{ id: number }>(`${sql} RETURNING id`, values))!.id;

/** Three organisations, one for each way of writing there was, and an email with a proposal, a reply sent and two drafts filed in its mailbox. */
async function keptBefore(db: Db): Promise<void> {
  await migrate(db, MIGRATIONS.slice(0, BEFORE));
  for (const automation of ['draft', 'mailbox']) await db.run(`INSERT INTO organizations (name, automation) VALUES ($1, $1)`, [automation]);
  const org = await one(db, `INSERT INTO organizations (name) VALUES ('none')`);
  const user = await one(db, `INSERT INTO users (email, password_hash) VALUES ('a@acme.example', 'x')`);
  const account = await one(db, `INSERT INTO accounts (org_id, user_id, kind, email, config_enc) VALUES ($1, $2, 'imap', 'me@acme.example', '')`, [org, user]);
  const thread = await one(db, `INSERT INTO threads (account_id, key, status) VALUES ($1, 'k', 'todo')`, [account]);
  const email = await one(db, `INSERT INTO emails (account_id, provider_id, date, thread_ref) VALUES ($1, 'INBOX:1', now(), $2)`, [account, thread]);
  await db.run(`INSERT INTO drafts (email_id, action, model, ai_text) VALUES ($1, 'prompt', 'm', '<p>Proposed.</p>')`, [email]);
  for (const mode of ['draft', 'sent', 'draft']) await db.run(`INSERT INTO replies (email_id, user_id, final_text, mode) VALUES ($1, $2, $3, $3)`, [email, user, mode]);
}

test('proposals are kept as proposals, writing is at fetch or on demand, and a draft filed in a mailbox is forgotten', async () => {
  const { db, drop } = await testDatabase('new');
  try {
    await keptBefore(db);
    await migrate(db);
    assert.deepEqual(await db.query(`SELECT ai_text FROM proposals`), [{ ai_text: '<p>Proposed.</p>' }]);
    assert.deepEqual(await db.query(`SELECT name, automation FROM organizations ORDER BY id`), [
      { name: 'draft', automation: 'fetch' },
      { name: 'mailbox', automation: 'fetch' },
      { name: 'none', automation: 'none' },
    ]);
    assert.deepEqual(await db.query(`SELECT mode, proposal_id FROM replies`), [{ mode: 'sent', proposal_id: null }], 'the reply sent stays; saras cannot tell what became of a draft in a mailbox');
    await db.run(`INSERT INTO replies (email_id, final_text, mode) SELECT id, 'one', 'draft' FROM emails`);
    await assert.rejects(db.run(`INSERT INTO replies (email_id, final_text, mode) SELECT id, 'two', 'draft' FROM emails`), 'an email has one draft at most');
  } finally {
    await drop();
  }
});
