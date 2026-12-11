// Migrating: bringing a database from where it stands to what this version of the server
// expects. Each migration is applied once, all of it or nothing, and written in a ledger
// (schema_migrations). Any number of servers may start at once on one database: a migration is
// applied under a lock by the first to get there, and the others find it done.
import type { Db } from '../db.ts';
import { errorMessage } from '../errors.ts';
import { MIGRATIONS } from './migrations.ts';
import type { Migration } from './migrations.ts';

const LEDGER = `CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
// Held until the transaction ends. Per schema: the test files, each in a schema of its own on
// one server, do not wait for each other.
const LOCK = `SELECT pg_advisory_xact_lock(hashtext('saras.migrations.' || current_schema()))`;

/** Where a database stands: what this version would still apply, and what was applied that it does not know. */
export interface Standing {
  pending: string[];
  /** Not empty on a database last migrated by a newer version. */
  unknown: string[];
}

/** The statements of a migration, separated by semicolons: but for those inside a body quoted `$$ … $$`, which are the body's own. */
export const statementsOf = (sql: string): string[] => (sql.match(/(?:\$\$[\s\S]*?\$\$|[^;])+/g) ?? []).map((s) => s.trim()).filter(Boolean);

async function applied(db: Db): Promise<string[]> {
  const found = await db.one<{ ledger: string | null }>(`SELECT to_regclass('schema_migrations')::text AS ledger`);
  if (!found?.ledger) return [];
  return (await db.query<{ id: string }>('SELECT id FROM schema_migrations ORDER BY id')).map((row) => row.id);
}

export async function standing(db: Db, migrations: Migration[] = MIGRATIONS): Promise<Standing> {
  const done = await applied(db);
  const known = migrations.map((migration) => migration.id);
  return { pending: known.filter((id) => !done.includes(id)), unknown: done.filter((id) => !known.includes(id)) };
}

/** One statement, a failure naming the migration and the statement at fault. */
const run = (tx: Db, migration: Migration, statement: string): Promise<number> =>
  tx.run(statement).catch((e) => {
    throw new Error(`migration ${migration.id} failed at "${statement.slice(0, 80)}": ${errorMessage(e)}`, { cause: e });
  });

/** Applies a migration in a transaction, unless it already was; and says whether it was applied here. */
const applyInTransaction = (db: Db, migration: Migration): Promise<boolean> =>
  db.transaction(async (tx) => {
    await tx.query(LOCK);
    await tx.run(LEDGER);
    if (await tx.one('SELECT 1 FROM schema_migrations WHERE id = $1', [migration.id])) return false;
    for (const statement of statementsOf(migration.sql)) await run(tx, migration, statement);
    await tx.run('INSERT INTO schema_migrations (id) VALUES ($1)', [migration.id]);
    return true;
  });

/**
 * The same for a migration that cannot run in a transaction: held across the servers by its own key, each statement committed as
 * it runs. The ledger exists already: the migrations before it ran in their transactions, under the lock.
 */
const applyOutsideTransaction = async (db: Db, migration: Migration): Promise<boolean> => {
  const release = await db.hold(`saras.migration.${migration.id}`);
  try {
    if (await db.one('SELECT 1 FROM schema_migrations WHERE id = $1', [migration.id])) return false;
    for (const statement of statementsOf(migration.sql)) await run(db, migration, statement);
    await db.run('INSERT INTO schema_migrations (id) VALUES ($1)', [migration.id]);
    return true;
  } finally {
    await release();
  }
};

/** Applies a migration unless it already was, and says whether it was applied here. */
const apply = (db: Db, migration: Migration): Promise<boolean> =>
  migration.outsideTransaction ? applyOutsideTransaction(db, migration) : applyInTransaction(db, migration);

/** Applies what is pending, in order, and returns what was applied here. A database that is up to date is only read. */
export async function migrate(db: Db, migrations: Migration[] = MIGRATIONS): Promise<string[]> {
  const { pending } = await standing(db, migrations);
  const here: string[] = [];
  for (const migration of migrations.filter((m) => pending.includes(m.id))) {
    if (await apply(db, migration)) here.push(migration.id);
  }
  return here;
}

/** For a server that does not migrate: waits for the one that does to bring the database to what this version expects. */
export async function migrated(db: Db, migrations: Migration[] = MIGRATIONS, { everyMs = 2_000, forMs = 300_000 } = {}): Promise<void> {
  const until = Date.now() + forMs;
  for (;;) {
    const { pending } = await standing(db, migrations);
    if (!pending.length) return;
    if (Date.now() >= until) throw new Error(`the database still lacks ${pending.join(', ')}: is a server with the role "migrate" started on it?`);
    await new Promise((resolve) => setTimeout(resolve, everyMs));
  }
}
