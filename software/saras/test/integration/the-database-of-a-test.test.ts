// The database of a test: started from a snapshot (test/support/snapshot.ts), it is what the
// migrations leave, table for table, index for index, row for row.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openDb } from '../../src/tooling/db.ts';
import type { Db } from '../../src/tooling/db.ts';
import { standing } from '../../src/tooling/db/migrate.ts';
import { testDatabase } from '../support/database.ts';

/** The schema a database is seen through, said without its name: columns, indexes, constraints. */
const SCHEMA = `
  SELECT table_name || '.' || column_name || ' ' || data_type || ' ' || is_nullable || ' ' || coalesce(column_default, '') AS line
    FROM information_schema.columns WHERE table_schema = current_schema()
  UNION ALL SELECT replace(indexdef, current_schema() || '.', '') FROM pg_indexes WHERE schemaname = current_schema()
  UNION ALL SELECT conrelid::regclass::text || ' ' || conname || ' ' || pg_get_constraintdef(oid) FROM pg_constraint WHERE connamespace = current_schema()::regnamespace
  ORDER BY 1`;

const TABLES = `SELECT table_name AS name FROM information_schema.tables WHERE table_schema = current_schema() ORDER BY 1`;

async function described(db: Db): Promise<{ schema: string[]; rows: Record<string, number> }> {
  const schema = (await db.query<{ line: string }>(SCHEMA)).map((row) => row.line);
  const rows: Record<string, number> = {};
  for (const { name } of await db.query<{ name: string }>(TABLES)) rows[name] = (await db.one<{ n: number }>(`SELECT count(*)::int AS n FROM ${name}`))?.n ?? 0;
  return { schema, rows };
}

test('the database a test starts from is what the migrations leave', async () => {
  const given = await testDatabase();
  const migrated = await testDatabase(openDb);
  try {
    assert.deepEqual(await standing(given.db), { pending: [], unknown: [] });
    const expected = await described(migrated.db);
    assert.ok(expected.schema.length > 50, 'the schema is seen');
    assert.deepEqual(await described(given.db), expected);
  } finally {
    await given.drop();
    await migrated.drop();
  }
});
