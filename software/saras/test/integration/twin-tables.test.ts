// Twin tables: two tables that keep the same columns are one concept modelled twice, and what is
// done to one is then forgotten for the other (decision 0072: retention and the end of a
// membership swept `replies` and missed `new_emails`, until decision 0078 made them one). The schema is read as the migrations leave
// it; a view is no table. A pair that is two on purpose is listed, with the decision that says why.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { testDatabase } from '../support/database.ts';

/** What every table has says nothing of what it keeps. */
const EVERYWHERE = ['id', 'org_id'];
/** Two tables may have this many columns of the same name, and no more. */
const MOST = 6;

/** Each entry names the decision that says why the two are two. There is none. */
const EXCEPTIONS: { tables: [string, string]; why: string }[] = [
];

const COLUMNS = `
  SELECT c.table_name AS "table", c.column_name AS "column"
    FROM information_schema.columns c JOIN information_schema.tables t USING (table_schema, table_name)
   WHERE c.table_schema = current_schema() AND t.table_type = 'BASE TABLE'`;

type Columns = Record<string, string[]>;

const isExcepted = (a: string, b: string): boolean => EXCEPTIONS.some(({ tables }) => tables.includes(a) && tables.includes(b));

/** The pairs of tables with more columns in common than allowed, as a reader would be told. */
function twinTables(columns: Columns, most = MOST, excepted = isExcepted): string[] {
  const tables = Object.keys(columns).sort();
  return tables.flatMap((a, at) =>
    tables.slice(at + 1).flatMap((b) => {
      const common = (columns[a] ?? []).filter((column) => (columns[b] ?? []).includes(column) && !EVERYWHERE.includes(column));
      if (common.length <= most || excepted(a, b)) return [];
      return [`${a} and ${b} have ${common.length} columns in common (${common.sort().join(', ')}): one concept kept twice? Generalise the table there is, or say why not in a decision and list the pair here`];
    }),
  );
}

async function columnsOfTheSchema(): Promise<Columns> {
  const { db, drop } = await testDatabase('migrated');
  try {
    const columns: Columns = {};
    for (const row of await db.query<{ table: string; column: string }>(COLUMNS)) (columns[row.table] ??= []).push(row.column);
    return columns;
  } finally {
    await drop();
  }
}

const letters = (count: number): string[] => [...'abcdefghij'].slice(0, count);

test('a table that keeps what another keeps is flagged, and the columns named', () => {
  const found = twinTables({ drafts: ['id', 'org_id', ...letters(7), 'x'], letters: ['id', 'org_id', ...letters(7), 'y'] }, MOST, () => false);
  assert.deepEqual(found.map((finding) => finding.split(':')[0]), ['drafts and letters have 7 columns in common (a, b, c, d, e, f, g)']);
});

test('what every table has is not counted, and a few columns of the same name are no twin', () => {
  assert.deepEqual(twinTables({ drafts: ['id', 'org_id', ...letters(6)], letters: ['id', 'org_id', ...letters(6)] }, MOST, () => false), []);
});

test('an exception is listed for twins there are, and taken away with them', async () => {
  const found = twinTables(await columnsOfTheSchema(), MOST, () => false);
  assert.deepEqual(found.map((finding) => finding.split(' have ')[0]), EXCEPTIONS.map(({ tables }) => tables.join(' and ')));
});

test('no two tables keep the same columns, but those a decision lets', async () => {
  assert.deepEqual(twinTables(await columnsOfTheSchema()), []);
});
