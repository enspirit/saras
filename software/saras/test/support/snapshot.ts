// The embedded database as a test wants it, started from a snapshot rather than from nothing,
// which spares a test most of what starting an embedded PostgreSQL costs: as the migrations leave
// it, for a test of the server; with nothing applied yet, for a test of what applies them. A
// snapshot is a file of the system's temporary directory, named after what makes it (the version of
// the embedded PostgreSQL, and the migrations for the first): a change to either makes another,
// and the first test file to need it writes it.
import { createHash } from 'node:crypto';
import { existsSync, globSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Db } from '../../src/tooling/db.ts';
import { embeddedDb } from '../../src/tooling/db/embedded.ts';
import type { EmbeddedDb } from '../../src/tooling/db/embedded.ts';
import { migrate, standing } from '../../src/tooling/db/migrate.ts';
import { MIGRATIONS } from '../../src/tooling/db/migrations.ts';

const embedded = readFileSync(join(import.meta.dirname, '../../node_modules/@electric-sql/pglite/package.json'), 'utf8');
const version = (JSON.parse(embedded) as { version: string }).version;

/** Where a snapshot is kept: `kind` says which, `made` what it is made of. */
const fileOf = (kind: string, made: unknown): string =>
  join(tmpdir(), `saras-test-database-${kind}-${createHash('sha256').update(JSON.stringify(made)).digest('hex').slice(0, 16)}.tar`);
const MIGRATED = fileOf('migrated', [version, MIGRATIONS]);
const NEW = fileOf('new', [version]);

/** Written aside then renamed: a test file running beside this one reads all of it or none. Those of its kind made of something else go. */
async function keep(db: EmbeddedDb, file: string): Promise<void> {
  const aside = `${file}.${process.pid}`;
  writeFileSync(aside, Buffer.from(await (await db.snapshot()).arrayBuffer()));
  renameSync(aside, file);
  for (const other of globSync(file.replace(/-[0-9a-f]{16}\.tar$/, '-*.tar'))) if (other !== file) rmSync(other, { force: true });
}

/** An embedded database in memory as `file` holds it; when there is no such file yet, as `made` makes it, kept for the next. */
async function from(file: string, made: (db: Db) => Promise<unknown>): Promise<Db> {
  if (existsSync(file)) return embeddedDb(null, new Blob([readFileSync(file)]));
  const db = embeddedDb(null);
  await made(db);
  await keep(db, file);
  return db;
}

/** An embedded database in memory, migrated: its snapshot holds every migration it is named after, or is refused. */
export async function migratedInMemory(): Promise<Db> {
  const db = await from(MIGRATED, migrate);
  const { pending } = await standing(db);
  if (pending.length) throw new Error(`${MIGRATED} is not the database its name says: it lacks ${pending.join(', ')}. Remove it.`);
  return db;
}

/** An embedded database in memory that nothing was applied to yet. */
export const newInMemory = (): Promise<Db> => from(NEW, (db) => db.query('SELECT 1'));
