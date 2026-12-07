// Every statement is the state's: SQL is written, and run, in the state of a module
// (src/domain/<module>/state/) and nowhere else in the server, but for what the database's own
// tooling and the clock keep for themselves. An operation asks the state by name; what a module
// keeps, and how, is read in one place. Run alone with
//   node --test test/unit/statements.test.ts
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';

const root = join(import.meta.dirname, '../..');

/** The state of a module. */
const STATE = /^src\/domain\/[^/]+\/state\//;

/** Where else a statement may be: the drivers and the migrations; the clock, whose ledger of turns is its own. */
const MAY = ['src/tooling/db/', 'src/tooling/db.ts', 'src/tooling/clock.ts'];

/** A statement run on the database or on a transaction, or the text of one. */
const RUNS = /\b(db|tx|on)\.(query|one|run)\b/;
const SQL = /[`'"]\s*(SELECT\s|INSERT INTO\s|UPDATE\s+\w+\s+SET\s|DELETE FROM\s|WITH\s+\w+\s+AS\s)/;

const sources = globSync(join(root, 'src/**/*.ts')).map((path) => relative(root, path));
const elsewhere = sources.filter((path) => !STATE.test(path) && !MAY.some((place) => path.startsWith(place)));
const holding = (pattern: RegExp): string[] => elsewhere.filter((path) => pattern.test(readFileSync(join(root, path), 'utf8')));

test('no statement is run outside the state', () => {
  assert.deepEqual(holding(RUNS), []);
});

test('no statement is written outside the state', () => {
  assert.deepEqual(holding(SQL), []);
});

test('the check sees the statements of the state', () => {
  const state = sources.filter((path) => STATE.test(path) && RUNS.test(readFileSync(join(root, path), 'utf8')));
  assert.ok(state.length > 10, `${state.length} files of the state run a statement`);
});
