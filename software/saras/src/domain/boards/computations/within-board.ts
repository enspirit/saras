// Pure: what keeps who asks with a key inside its board (decision 0161). The state of the emails puts it on everything it reads for them.
import type { Conditions } from '../../emails/computations/conditions.ts';
import type { Actor } from '../../world.ts';
import { conditionsOf } from './boards.ts';

/**
 * That the thread of an email `e` is on the board of the key, now, its parameters numbered from `first`; nothing for who asks with a
 * session. A thread on the board is there whole, the replies sent in it too.
 */
export function withinBoard({ organization, key }: Pick<Actor, 'key'> & { organization: Pick<Actor['organization'], 'id'> }, first: number): Conditions {
  if (!key) return { sql: [], params: [] };
  const { sql, params } = conditionsOf(key.filter, first + 1);
  const shown = [`t.account_id IN (SELECT o.id FROM accounts o WHERE o.org_id = $${first})`, ...sql].join(' AND ');
  return { sql: [`e.thread_ref IN (SELECT e.thread_ref FROM emails e JOIN threads t ON t.id = e.thread_ref WHERE ${shown})`], params: [organization.id, ...params] };
}
