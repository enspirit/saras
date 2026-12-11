// The events of the server: each thing it does is a pair, `<thing>.started` and `<thing>.ended`,
// with the same fields, the outcome (ok, refused, failed) and the milliseconds it took. Whatever
// is logged while it runs carries its fields too (log.ts), so a line of a database access says
// which operation, which job and which request it belongs to. See doc/decisions/0062.
import { errorKind } from './errors.ts';
import { about, log } from './log.ts';
import type { Fields, Level } from './log.ts';

export type Outcome = 'ok' | 'refused' | 'failed';

/** What a thrown value says of its outcome: a refusal of an operation names its code and kind; anything else, its kind of failure only. */
function outcomeOf(e: unknown): Fields {
  const refusal = e as { kind?: unknown; problem?: { code?: unknown } } | null;
  if (refusal && typeof refusal === 'object' && typeof refusal.kind === 'string' && typeof refusal.problem?.code === 'string') {
    return { outcome: 'refused' satisfies Outcome, refusal: refusal.kind, code: refusal.problem.code };
  }
  return { outcome: 'failed' satisfies Outcome, ...errorKind(e) };
}

/**
 * Runs `fn` as one thing the server does: `<name>.started` is logged, `fn` runs with `fields` on every line it logs, then
 * `<name>.ended` with the outcome and the time. What `fn` throws is thrown on, and says its outcome in the `ended` line, at
 * `failure`'s level when it failed.
 */
export async function span<T>(name: string, fields: Fields, fn: () => Promise<T>, ended: Level = 'debug', failure: Level = 'warn'): Promise<T> {
  const started = Date.now();
  return about(fields, async () => {
    log.trace(`${name}.started`);
    try {
      const result = await fn();
      log[ended](`${name}.ended`, { outcome: 'ok', ms: Date.now() - started });
      return result;
    } catch (e) {
      const outcome = outcomeOf(e);
      // A refusal is an answer, at the level of the span; a failure is for whoever reads a warning.
      log[outcome.outcome === 'refused' ? ended : failure](`${name}.ended`, { ...outcome, ms: Date.now() - started });
      throw e;
    }
  });
}

/** An object whose functions are each a service call: `service` is the world component asked, `call` what it was asked. */
export function services<T extends object>(service: string, target: T): T {
  return Object.fromEntries(
    Object.entries(target).map(([call, held]) => [
      call,
      typeof held === 'function' ? (...args: unknown[]) => span('service', { service, call }, () => Promise.resolve((held as (...a: unknown[]) => unknown).apply(target, args))) : held,
    ]),
  ) as T;
}
