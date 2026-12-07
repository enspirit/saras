// State: what is changed of several emails at once: those that meet the conditions of a selection,
// among those the member may see (email-summaries.ts).
import type { Sql } from '../../../tooling/db.ts';
import type { Conditions } from '../computations/conditions.ts';
import type { Actor } from '../../world.ts';
import { idsMeeting } from './email-summaries.ts';

/** What changes in each email: `set` says it, `$n` being its one parameter; `only` is a further condition. */
interface Change {
  set: (n: number) => string;
  param: unknown;
  only?: string;
}

/** Changes those emails, and returns how many changed. */
async function change(db: Sql, actor: Actor, conditions: Conditions, { set, param, only = '' }: Change): Promise<number> {
  const done = await db.one<{ changed: number }>(
    `WITH changed AS (UPDATE emails SET ${set(3 + conditions.params.length)} WHERE ${only}id IN (${idsMeeting(conditions)}) RETURNING 1) SELECT count(*)::int AS changed FROM changed`,
    [actor.organization.id, actor.member.id, ...conditions.params, param],
  );
  return done?.changed ?? 0;
}

/** Where a member puts the emails of a selection, but those replied to. */
export const sortSelectionByMember = (db: Sql, actor: Actor, conditions: Conditions, status: string): Promise<number> =>
  change(db, actor, conditions, { set: (n) => `status = $${n}, triage_source = 'user'`, param: status, only: `status <> 'sent' AND ` });

/** The value a member gives the emails of a selection for an attribute, kept with their others; or taken away, when null. */
export const giveValueToSelection = (db: Sql, actor: Actor, conditions: Conditions, key: string, value: string | null): Promise<number> =>
  value === null
    ? change(db, actor, conditions, { set: (n) => `attributes_json = (attributes_json::jsonb - $${n})::text`, param: key })
    : change(db, actor, conditions, { set: (n) => `attributes_json = (attributes_json::jsonb || $${n}::jsonb)::text`, param: JSON.stringify({ [key]: { value, source: 'user' } }) });
