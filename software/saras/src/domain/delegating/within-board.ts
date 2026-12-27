// What an AI agent reaches: the conversations its board shows the member who gave it its key, at the moment it asks, and no
// other. Everything an agent does goes through here, and names a conversation it finds here (decision 0160).
import type { ThreadSummary } from '../../../shared/email.ts';
import type { Sql } from '../../tooling/db.ts';
import { conditionsOf } from '../boards/computations/boards.ts';
import { both } from '../emails/computations/conditions.ts';
import type { Conditions } from '../emails/computations/conditions.ts';
import { threadSummaries } from '../emails/state/threads.ts';
import { Refusal } from '../refusal.ts';
import type { Delegate } from './state/board-keys.ts';

/** The conditions of the board of a key, with more: `more` is given the number its first parameter has. */
export function withinBoard({ key }: Delegate, more: (first: number) => Conditions): Conditions {
  const own = conditionsOf(key.filter, 3);
  return both(own, more(3 + own.params.length));
}

/** The conversation of this number, on the board of the key; refused as not found otherwise: what is outside does not exist. */
export async function conversationWithin(db: Sql, delegate: Delegate, id: number): Promise<ThreadSummary> {
  const [thread] = await threadSummaries(db, delegate.actor, withinBoard(delegate, (n) => ({ sql: [`e.thread_ref = $${n}`], params: [id] })), 1);
  if (!thread) throw new Refusal('notFound', 'boardKeys.outside');
  return thread;
}
