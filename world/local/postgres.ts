// The PostgreSQL server of this machine, and the one database of it this stack ever touches.
//
// Where the server is, and who asks, are said as PostgreSQL's own tools hear it (PGHOST, PGPORT,
// PGUSER, PGPASSWORD): the name of the database is not theirs to say. It is `saras_suites`, made
// anew when the stack starts, and no other is dropped, emptied or read.
import { createRequire } from 'node:module';
import { userInfo } from 'node:os';

/** A connection, as the driver of the server gives one: nothing is installed for this stack. */
export interface Connection {
  connect(): Promise<void>;
  query(statement: string, values?: (string | null)[]): Promise<unknown>;
  end(): Promise<void>;
}

const { Client } = createRequire(new URL('../../software/saras/', import.meta.url))('pg') as { Client: new (options: { connectionString: string }) => Connection };

export const DATABASE = 'saras_suites';

/** The address of a database of that server. */
export function urlOf(database: string, env: NodeJS.ProcessEnv = process.env): string {
  const who = encodeURIComponent(env.PGUSER || userInfo().username) + (env.PGPASSWORD ? `:${encodeURIComponent(env.PGPASSWORD)}` : '');
  return `postgres://${who}@${env.PGHOST || '127.0.0.1'}:${env.PGPORT || '5432'}/${database}`;
}

export async function connected(database: string): Promise<Connection> {
  const connection = new Client({ connectionString: urlOf(database) });
  await connection.connect().catch((error: Error) => {
    throw new Error(`PostgreSQL does not let this stack in (${error.message}). PGHOST, PGPORT, PGUSER and PGPASSWORD say where it is and who asks, as they do psql.`);
  });
  return connection;
}

/** The database of the suites, empty: the server migrates it when it starts. */
export async function databaseMadeAnew(): Promise<void> {
  const server = await connected('postgres');
  try {
    await server.query(`DROP DATABASE IF EXISTS ${DATABASE} WITH (FORCE)`);
    await server.query(`CREATE DATABASE ${DATABASE}`);
  } finally {
    await server.end();
  }
}
