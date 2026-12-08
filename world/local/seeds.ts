// The seeds of the stack, installed without dbagent: what `POST /seeds/install` of dbagent does,
// and nothing else of it, for a stack that has no container to run it in.
//
//   GET  /ping                    the database answers
//   POST /seeds/install?id=NAME   every table the seed names is emptied, then filled with it
//
// A seed is what software/storage says: a folder that may inherit another (metadata.json), a file
// of rows per table, numbered in the order the tables are filled, and the statements to run
// before and after. dbagent is the reference, and the stack of containers runs it: a seed that
// installs here and not there is a defect of this file.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { basename, join } from 'node:path';
import type { Connection } from './postgres.ts';

interface Seed {
  /** The file of rows of each table: a seed's own takes the place of the one it inherits. */
  tables: Map<string, string>;
  before: string[];
  after: string[];
}

const NAME = /^[\w-]+(\/[\w-]+)*$/;
const read = (file: string): string => readFileSync(file, 'utf8');
const quoted = (name: string): string => name.split('.').map((part) => `"${part.replaceAll('"', '""')}"`).join('.');

/** A seed and what it inherits, the inherited first. */
export function seedOf(data: string, name: string): Seed {
  if (!NAME.test(name)) throw new Error(`not the name of a seed: ${name}`);
  const folder = join(data, name);
  const { inherits } = JSON.parse(read(join(folder, 'metadata.json'))) as { inherits?: string };
  const seed: Seed = inherits ? seedOf(data, inherits) : { tables: new Map(), before: [], after: [] };
  for (const file of readdirSync(folder)) {
    const table = /^\d+-(.+)\.json$/.exec(file)?.[1];
    if (table) seed.tables.set(table, join(folder, file));
  }
  if (existsSync(join(folder, 'before_seeding.sql'))) seed.before.push(join(folder, 'before_seeding.sql'));
  if (existsSync(join(folder, 'after_seeding.sql'))) seed.after.push(join(folder, 'after_seeding.sql'));
  return seed;
}

/** The rows of a table, each value as text: the database reads it as the column's type, as it does a literal of dbagent. */
async function fill(db: Connection, table: string, rows: Record<string, unknown>[]): Promise<void> {
  if (rows.length === 0) return;
  const columns = Object.keys(rows[0] ?? {});
  const text = (value: unknown): string | null => (value === null || value === undefined ? null : typeof value === 'object' ? JSON.stringify(value) : String(value));
  for (let from = 0; from < rows.length; from += 500) {
    const some = rows.slice(from, from + 500);
    const places = some.map((_, row) => `(${columns.map((_, column) => `$${row * columns.length + column + 1}`).join(', ')})`).join(', ');
    await db.query(`INSERT INTO ${quoted(table)} (${columns.map(quoted).join(', ')}) VALUES ${places}`, some.flatMap((row) => columns.map((column) => text(row[column]))));
  }
}

/** A seed installed, wholly or not at all: its tables emptied, the last filled first, then filled. */
export async function install(db: Connection, seed: Seed): Promise<void> {
  const tables = [...seed.tables].sort(([, a], [, b]) => (basename(a) < basename(b) ? -1 : 1));
  await db.query('BEGIN');
  try {
    for (const file of seed.before) await db.query(read(file));
    for (const [table] of tables.toReversed()) await db.query(`DELETE FROM ${quoted(table)}`);
    for (const [table, file] of tables) await fill(db, table, JSON.parse(read(file)) as Record<string, unknown>[]);
    for (const file of seed.after) await db.query(read(file));
    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
}

/** What stands in for dbagent, on this machine alone. One seed is installed at a time. */
export function seeds(db: Connection, data: string): Server {
  let last: Promise<unknown> = Promise.resolve();
  const answered = (url: URL, method: string): Promise<unknown> => {
    if (method === 'GET' && url.pathname === '/ping') return db.query('SELECT 1');
    if (method === 'POST' && url.pathname === '/seeds/install') return install(db, seedOf(data, url.searchParams.get('id') ?? ''));
    return Promise.reject(new Error(`nothing at ${method} ${url.pathname}`));
  };
  return createServer((request, response) => {
    last = last
      .then(() => answered(new URL(request.url ?? '/', 'http://127.0.0.1'), request.method ?? 'GET'))
      .then(() => response.end('ok'), (error: Error) => response.writeHead(500).end(`${error.message}\n`));
  });
}
