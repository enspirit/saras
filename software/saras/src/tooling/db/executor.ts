// What the server driver and the embedded one have in common, once narrowed to our needs.
import type { Db } from '../db.ts';
import { log, logs } from '../log.ts';
import { accessOf } from './access.ts';

export interface Executor {
  execute(sql: string, params: unknown[]): Promise<{ rows: unknown[]; affected: number }>;
}

/** A statement as the log names it: `state.read` or `state.changed`, its kind of state and its tables, never its values (decision 0062). */
async function observed(executor: Executor, sql: string, params: unknown[]): Promise<{ rows: unknown[]; affected: number }> {
  if (!logs('trace')) return executor.execute(sql, params);
  const started = Date.now();
  const result = await executor.execute(sql, params);
  const { verb, ...about } = accessOf(sql);
  log.trace(verb === 'read' ? 'state.read' : 'state.changed', { ...about, rows: result.rows.length || result.affected, ms: Date.now() - started });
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
