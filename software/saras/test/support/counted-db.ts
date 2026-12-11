// A database that counts the statements run on it, in a transaction or not: what a test holds a
// fetch to, whatever the number of emails it brings.
import type { Db } from '../../src/tooling/db.ts';

export function countedDb(db: Db): { db: Db; turn: () => number } {
  let statements = 0;
  const counting = (inner: Db): Db => ({
    ...inner,
    query: (sql, params) => ((statements += 1), inner.query(sql, params)),
    one: (sql, params) => ((statements += 1), inner.one(sql, params)),
    run: (sql, params) => ((statements += 1), inner.run(sql, params)),
    transaction: (fn) => inner.transaction((tx) => fn(counting(tx))),
    hold: (key) => inner.hold(key),
    holdIfFree: (key) => inner.holdIfFree(key),
    close: () => inner.close(),
  });
  return {
    db: counting(db),
    turn: () => [statements, (statements = 0)][0]!,
  };
}
