// State: what is changed of several emails at once: those that meet the conditions of a selection,
// among those the member may see (email-summaries.ts). A standing and the value of
// an attribute are the thread's: both change the threads of those emails.
import type { Sql } from '../../../tooling/db.ts';
import type { Conditions } from '../computations/conditions.ts';
import type { Actor } from '../../world.ts';
import { idsMeeting } from './email-summaries.ts';

/** What changes in each row: `set` says it, `$n` being its one parameter. */
interface Change {
  set: (n: number) => string;
  param: unknown;
}

const paramsOf = (actor: Actor, conditions: Conditions, param: unknown): unknown[] => [actor.organization.id, actor.member.id, ...conditions.params, param];

/** Changes the threads the emails of the selection belong to, and returns how many of those emails changed with them. */
async function changeThreads(db: Sql, actor: Actor, conditions: Conditions, { set, param }: Change): Promise<number> {
  const meeting = idsMeeting(conditions);
  const done = await db.one<{ changed: number }>(
    `WITH changed AS (UPDATE threads t SET ${set(3 + conditions.params.length)} WHERE t.id IN (SELECT e.thread_ref FROM emails e WHERE e.id IN (${meeting})) RETURNING t.id)
     SELECT count(*)::int AS changed FROM emails e JOIN changed c ON c.id = e.thread_ref WHERE e.id IN (${meeting})`,
    paramsOf(actor, conditions, param),
  );
  return done?.changed ?? 0;
}

/** Where a member puts the threads of the emails of a selection: no rule put them there. */
export const sortSelectionByMember = (db: Sql, actor: Actor, conditions: Conditions, status: string): Promise<number> =>
  changeThreads(db, actor, conditions, { set: (n) => `status = $${n}, status_rule = NULL`, param: status });

/** The value a member gives the threads of the emails of a selection for an attribute, kept with their others; or taken away, when null. */
export const giveValueToSelection = (db: Sql, actor: Actor, conditions: Conditions, key: string, value: string | null): Promise<number> =>
  value === null
    ? changeThreads(db, actor, conditions, { set: (n) => `attributes_json = (t.attributes_json::jsonb - $${n})::text`, param: key })
    : changeThreads(db, actor, conditions, { set: (n) => `attributes_json = (t.attributes_json::jsonb || $${n}::jsonb)::text`, param: JSON.stringify({ [key]: { value } }) });
