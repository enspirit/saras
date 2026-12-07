// The embedded database as the migrations leave it, kept in a file: a test file starts from it
// rather than from nothing, which spares it most of what starting an embedded PostgreSQL costs.
// The file is named after the migrations and the version of the embedded PostgreSQL: a change to
// either makes another, and the first test file to need it writes it.
import { createHash } from 'node:crypto';
import { existsSync, globSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Db } from '../../src/tooling/db.ts';
import { embeddedDb } from '../../src/tooling/db/embedded.ts';
import { migrate, standing } from '../../src/tooling/db/migrate.ts';
import { MIGRATIONS } from '../../src/tooling/db/migrations.ts';

const KEPT = 'saras-test-database-';
const embedded = readFileSync(join(import.meta.dirname, '../../node_modules/@electric-sql/pglite/package.json'), 'utf8');
const version = (JSON.parse(embedded) as { version: string }).version;
const key = createHash('sha256').update(JSON.stringify([version, MIGRATIONS])).digest('hex').slice(0, 16);
const file = join(tmpdir(), `${KEPT}${key}.tar`);

/** Written aside then renamed: a test file running beside this one reads all of it or none. Those of other migrations go. */
function keep(snapshot: Buffer): void {
  const aside = `${file}.${process.pid}`;
  writeFileSync(aside, snapshot);
  renameSync(aside, file);
  for (const other of globSync(join(tmpdir(), `${KEPT}*.tar`))) if (other !== file) rmSync(other, { force: true });
}

async function migratedAfresh(): Promise<Db> {
  const db = embeddedDb(null);
  await migrate(db);
  keep(Buffer.from(await (await db.snapshot()).arrayBuffer()));
  return db;
}

/** An embedded database in memory, migrated: from the snapshot when there is one, which holds every migration it is named after. */
export async function migratedInMemory(): Promise<Db> {
  if (!existsSync(file)) return migratedAfresh();
  const db = embeddedDb(null, new Blob([readFileSync(file)]));
  const { pending } = await standing(db);
  if (pending.length) throw new Error(`${file} is not the database its name says: it lacks ${pending.join(', ')}. Remove it.`);
  return db;
}
