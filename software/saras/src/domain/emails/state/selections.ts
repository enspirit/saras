// State: what is changed of several emails at once: those that meet the conditions of a selection,
// among those the member may see (email-summaries.ts). A standing is the thread's: it changes the
// threads of those emails; an attribute is the email's own, and changes those emails.
import type { Sql } from '../../../tooling/db.ts';
import type { Conditions } from '../computations/conditions.ts';
import type { Actor } from '../../world.ts';
import { idsMeeting } from './email-summaries.ts';

/** What changes in each row: `set` says it, `$n` being its one parameter; `only` is a further condition. */
interface Change {
  set: (n: number) => string;
  param: unknown;
  only?: string;
}

const paramsOf = (actor: Actor, conditions: Conditions, param: unknown): unknown[] => [actor.organization.id, actor.member.id, ...conditions.params, param];

/** Changes the emails of the selection, and returns how many changed. */
async function changeEmails(db: Sql, actor: Actor, conditions: Conditions, { set, param, only = '' }: Change): Promise<number> {
  const done = await db.one<{ changed: number }>(
    `WITH changed AS (UPDATE emails SET ${set(3 + conditions.params.length)} WHERE ${only}id IN (${idsMeeting(conditions)}) RETURNING 1) SELECT count(*)::int AS changed FROM changed`,
    paramsOf(actor, conditions, param),
  );
  return done?.changed ?? 0;
}

/** Changes the threads the emails of the selection belong to, and returns how many of those emails changed with them. */
async function changeThreads(db: Sql, actor: Actor, conditions: Conditions, { set, param, only = '' }: Change): Promise<number> {
  const meeting = idsMeeting(conditions);
  const done = await db.one<{ changed: number }>(
    `WITH changed AS (UPDATE threads t SET ${set(3 + conditions.params.length)} WHERE ${only}t.id IN (SELECT e.thread_ref FROM emails e WHERE e.id IN (${meeting})) RETURNING t.id)
     SELECT count(*)::int AS changed FROM emails e JOIN changed c ON c.id = e.thread_ref WHERE e.id IN (${meeting})`,
    paramsOf(actor, conditions, param),
  );
  return done?.changed ?? 0;
}

/** Where a member puts the emails of a selection, but those whose thread is replied to. */
export const sortSelectionByMember = (db: Sql, actor: Actor, conditions: Conditions, status: string): Promise<number> =>
  changeThreads(db, actor, conditions, { set: (n) => `status = $${n}, triage_source = 'user'`, param: status, only: `t.status <> 'sent' AND ` });

/** The value a member gives the emails of a selection for an attribute, kept with their others; or taken away, when null. */
export const giveValueToSelection = (db: Sql, actor: Actor, conditions: Conditions, key: string, value: string | null): Promise<number> =>
  value === null
    ? changeEmails(db, actor, conditions, { set: (n) => `attributes_json = (attributes_json::jsonb - $${n})::text`, param: key })
    : changeEmails(db, actor, conditions, { set: (n) => `attributes_json = (attributes_json::jsonb || $${n}::jsonb)::text`, param: JSON.stringify({ [key]: { value, source: 'user' } }) });
