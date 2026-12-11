// What the server driver and the embedded one have in common, once narrowed to our needs.
import type { Db } from '../db.ts';
import { log, logs } from '../log.ts';
import { exportSpan, spanIds } from '../events.ts';
import { accessOf } from './access.ts';

export interface Executor {
  execute(sql: string, params: unknown[]): Promise<{ rows: unknown[]; affected: number }>;
}

/**
 * A statement as the log names it (`state.read` or `state.changed`, its kind of state and its tables, never its values, decision 0062), and as
 * a span of the operation that runs it: a call from the server to its storage, in the tree of the trace.
 */
async function observed(executor: Executor, sql: string, params: unknown[]): Promise<{ rows: unknown[]; affected: number }> {
  const ids = spanIds();
  const started = Date.now();
  const result = await executor.execute(sql, params);
  const { verb, op, tables, columns, kind } = accessOf(sql);
  const rows = result.rows.length || result.affected;
  exportSpan('state', ids, { verb, op, tables: tables.join(','), columns: columns.join(','), kind, rows }, started, false);
  if (logs('trace')) log.trace(verb === 'read' ? 'state.read' : 'state.changed', { tables, columns, kind, rows, ms: Date.now() - started });
  return result;
}

/** The query helpers, on top of anything that can execute SQL. */
export function queries(executor: Executor): Pick<Db, 'query' | 'one' | 'run'> {
  const execute = (sql: string, params: unknown[]) => observed(executor, sql, params);
  return {
    query: async <T>(sql: string, params: unknown[] = []) => (await execute(sql, params)).rows as T[],
    one: async <T>(sql: string, params: unknown[] = []) => (await execute(sql, params)).rows[0] as T | undefined,
    run: async (sql, params = []) => (await execute(sql, params)).affected,
  };
}

/** Holding a key is the database's, not a transaction's. */
export type Holds = Pick<Db, 'hold' | 'holdIfFree'>;

/** Inside a transaction, a nested one simply joins it. */
export const inTransaction = (executor: Executor, holds: Holds): Db => {
  const tx: Db = { ...queries(executor), ...holds, transaction: (fn) => fn(tx), close: async () => {} };
  return tx;
};
