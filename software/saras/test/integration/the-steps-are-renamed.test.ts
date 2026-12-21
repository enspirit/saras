// What a database kept before the steps were named by what they are becomes (migration 0051, decision 0131): every key
// kept is the new one, wherever it was kept, and nothing that is no key of a step is touched.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Db } from '../../src/tooling/db.ts';
import { migrate } from '../../src/tooling/db/migrate.ts';
import { MIGRATIONS } from '../../src/tooling/db/migrations.ts';
import { testDatabase } from '../support/database.ts';

const BEFORE = MIGRATIONS.findIndex((migration) => migration.id === '0051-the-steps-are-named-by-what-they-are');

const one = async (db: Db, sql: string, values: unknown[] = []): Promise<number> => (await db.one<{ id: number }>(`${sql} RETURNING id`, values))!.id;

/** An organisation whose threads stand in every step, with a line, a board, a new email and colours that name the old keys. */
async function keptBefore(db: Db): Promise<number> {
  await migrate(db, MIGRATIONS.slice(0, BEFORE));
  const org = await one(db, `INSERT INTO organizations (name) VALUES ('acme')`);
  const user = await one(db, `INSERT INTO users (email, password_hash) VALUES ('a@acme.example', 'x')`);
  const account = await one(db, `INSERT INTO accounts (org_id, user_id, kind, email, config_enc) VALUES ($1, $2, 'imap', 'me@acme.example', '')`, [org, user]);
  for (const status of ['sort', 'todo', 'sent', 'none', 'ignored']) await db.run(`INSERT INTO threads (account_id, key, status) VALUES ($1, $2, $2)`, [account, status]);
  await db.run(`INSERT INTO replies (org_id, account_id, final_text, mode, begins_in) VALUES ($1, $2, '', 'draft', 'todo')`, [org, account]);
  await db.run(
    `INSERT INTO sorting_lines (org_id, pattern, on_event, after_days, standing_in, gives_json, having_json) VALUES ($1, '@x.example', 'stay', 7, $2, $3, $4)`,
    [org, ['none', 'done', 'ignored'], '{"status":"ignored"}', '{"status":["sent","todo"],"1001":["2"]}'],
  );
  await db.run(`INSERT INTO boards (org_id, user_id, name, filter_json) VALUES ($1, $2, 'b', $3)`, [org, user, '{"attributes":{"status":["none","sort"]},"search":"todo"}']);
  await db.run(`INSERT INTO attributes (org_id, key, name, values_json) VALUES ($1, 'status', 'Stands in', $2)`, [org, '[{"key":"sent","color":"red"},{"label":"x"}]']);
  return org;
}

test('every key of a step kept is the new one, and nothing else changes', async () => {
  const { db, drop } = await testDatabase('new');
  try {
    await keptBefore(db);
    await migrate(db);
    assert.deepEqual((await db.query<{ status: string }>(`SELECT status FROM threads ORDER BY id`)).map((t) => t.status), ['sort', 'ours', 'waiting', 'closed', 'dropped']);
    assert.deepEqual(await db.query(`SELECT begins_in FROM replies`), [{ begins_in: 'ours' }]);
    const [line] = await db.query<{ standing_in: string[]; gives_json: string; having_json: string }>(`SELECT standing_in, gives_json, having_json FROM sorting_lines`);
    assert.deepEqual(line!.standing_in, ['closed', 'done', 'dropped'], 'sorted, as a line keeps it; a type stays');
    assert.deepEqual([JSON.parse(line!.gives_json), JSON.parse(line!.having_json)], [{ status: 'dropped' }, { status: ['waiting', 'ours'], 1001: ['2'] }]);
    const [board] = await db.query<{ filter_json: string }>(`SELECT filter_json FROM boards`);
    assert.deepEqual(JSON.parse(board!.filter_json), { attributes: { status: ['closed', 'sort'] }, search: 'todo' }, 'what is searched is no key');
    const [attribute] = await db.query<{ values_json: string }>(`SELECT values_json FROM attributes WHERE key = 'status'`);
    assert.deepEqual(JSON.parse(attribute!.values_json), [{ key: 'waiting', color: 'red' }, { label: 'x' }]);
    await assert.rejects(db.run(`UPDATE threads SET status = 'todo'`), 'an old key is no step');
  } finally {
    await drop();
  }
});
