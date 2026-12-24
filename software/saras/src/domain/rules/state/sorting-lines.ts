// State: the sorting lines, the rule every organisation has (decisions 0071, 0088). A member sees those that hold for every mailbox and
// those of the mailboxes they may use, each with the name of who wrote it: a line keeps mail from the others' threads to sort.
import type { Sql } from '../../../tooling/db.ts';
import { Refusal } from '../../refusal.ts';
import type { Actor } from '../../world.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';
import type { Line } from '../computations/sorting-lines.ts';
import type { Gives, LineEvent, MailboxEffect, StepNamed } from '../../../../shared/rule.ts';

interface LineRow {
  id: number;
  pattern: string | null;
  subject: string | null;
  sentTo: string | null;
  newsletter: boolean;
  machine: boolean;
  person: boolean;
  files: boolean;
  forwardTo: string | null;
  writtenAt: Date;
  authorId: number | null;
  on: LineEvent;
  standingIn: StepNamed[] | null;
  afterDays: number | null;
  afterHours: number | null;
  effect: MailboxEffect | null;
  having_json: string | null;
  mailbox: number | null;
  gives_json: string;
  by: string | null;
}

/** A line as it is kept: with the name of the member who wrote it last, none once they are gone. */
export type LineKept = Line & { by: string | null; sentTo: string | null; files: boolean; forwardTo: string | null };

const LINE = 'l.id, l.pattern, l.subject, l.sent_to AS "sentTo", l.newsletter, l.machine, l.person, l.files, l.forward_to AS "forwardTo", l.written_at AS "writtenAt", l.user_id AS "authorId", l.on_event AS on, l.standing_in AS "standingIn", l.after_days AS "afterDays", l.after_hours AS "afterHours", l.effect, l.having_json, l.account_id AS mailbox, l.gives_json, (SELECT u.name FROM users u WHERE u.id = l.user_id) AS by';
const SEEN = `l.org_id = $1 AND (l.account_id IS NULL OR l.account_id IN (SELECT a.id FROM accounts a WHERE ${mayUse('$1', '$2')}))`;
const lineOf = ({ gives_json, having_json, writtenAt: _written, authorId: _author, ...line }: LineRow): LineKept => ({ ...line, having: having_json ? JSON.parse(having_json) : null, gives: JSON.parse(gives_json) });

/** A line as a fetch reads it: with when it was written and by whom, from which and as whom it forwards (decision 0154). */
const lineWritten = (row: LineRow): Line => ({ ...lineOf(row), writtenAt: row.writtenAt, authorId: row.authorId });

/** The lines a member sees, in the order of their patterns, those of anyone last, then of their subjects. */
export const linesSeenBy = async (db: Sql, { member, organization }: Actor): Promise<LineKept[]> =>
  (await db.query<LineRow>(`SELECT ${LINE} FROM sorting_lines l WHERE ${SEEN} ORDER BY l.on_event DESC, l.pattern COLLATE "C" NULLS LAST, l.subject COLLATE "C" NULLS FIRST, l.account_id NULLS FIRST`, [organization.id, member.id])).map(lineOf);

/** The lines of an organisation, whichever mailbox each holds for, in the same order: what its rules say of every mailbox, for the software. */
export const linesOfOrganization = async (db: Sql, organizationId: number): Promise<LineKept[]> =>
  (await db.query<LineRow>(`SELECT ${LINE} FROM sorting_lines l WHERE l.org_id = $1 ORDER BY l.on_event DESC, l.pattern COLLATE "C" NULLS LAST, l.subject COLLATE "C" NULLS FIRST, l.account_id NULLS FIRST`, [organizationId])).map(lineOf);

/** The line with this number, if the member sees it. Refused as not found otherwise: what one may not see does not exist. */
export async function lineFor(db: Sql, { member, organization }: Actor, id: number): Promise<LineKept> {
  const line = await db.one<LineRow>(`SELECT ${LINE} FROM sorting_lines l WHERE ${SEEN} AND l.id = $3`, [organization.id, member.id, id]);
  if (!line) throw new Refusal('notFound', 'rules.notFound');
  return lineOf(line);
}

/** Keeps a line: one more, or what the one of these conditions and this mailbox gives from now on, which is then of who says so. */
export async function keepLine(db: Sql, { member, organization }: Actor, { pattern, subject, sentTo, newsletter, machine, person, files, forwardTo, on, standingIn, afterDays, afterHours, effect, having, mailbox, gives }: Omit<Line, 'id'>): Promise<LineKept> {
  const kept = await db.one<LineRow>(
    `INSERT INTO sorting_lines AS l (org_id, account_id, user_id, pattern, subject, newsletter, gives_json, on_event, standing_in, having_json, after_days, after_hours, effect, machine, person, files, forward_to, sent_to) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
     ON CONFLICT (org_id, COALESCE(account_id, 0), COALESCE(pattern, ''), COALESCE(subject, ''), COALESCE(sent_to, ''), newsletter, machine, person, files, on_event, COALESCE(standing_in, '{}'), COALESCE(having_json, ''), COALESCE(after_days, 0), COALESCE(after_hours, 0), COALESCE(effect, ''))
     DO UPDATE SET gives_json = EXCLUDED.gives_json, forward_to = EXCLUDED.forward_to, user_id = EXCLUDED.user_id, written_at = now() RETURNING ${LINE}`,
    [organization.id, mailbox, member.id, pattern, subject, newsletter, JSON.stringify(gives), on, standingIn, having && JSON.stringify(having), afterDays, afterHours, effect, machine, person, files ?? false, forwardTo ?? null, sentTo ?? null],
  );
  return lineOf(kept!);
}

export const forgetLine = async (db: Sql, id: number): Promise<void> => void (await db.run('DELETE FROM sorting_lines WHERE id = $1', [id]));

/** What the line of these conditions and this mailbox gives now, in the member's organisation; nothing, when there is none. */
export const givenAt = async (db: Sql, { organization }: Actor, { pattern, subject, sentTo, newsletter, machine, person, files, on, standingIn, afterDays, afterHours, effect, having, mailbox }: Omit<Line, 'id' | 'gives' | 'forwardTo'>): Promise<Gives | null> =>
  ((row) => (row ? JSON.parse(row.gives_json) : null))(await db.one<{ gives_json: string }>(
    `SELECT gives_json FROM sorting_lines WHERE org_id = $1 AND COALESCE(account_id, 0) = COALESCE($2, 0)
       AND pattern IS NOT DISTINCT FROM $3 AND subject IS NOT DISTINCT FROM $4 AND newsletter = $5 AND on_event = $6 AND COALESCE(standing_in, '{}') = COALESCE($7::text[], '{}') AND COALESCE(having_json, '') = COALESCE($8, '') AND COALESCE(after_days, 0) = COALESCE($9, 0) AND COALESCE(after_hours, 0) = COALESCE($11, 0) AND COALESCE(effect, '') = COALESCE($10, '') AND machine = $12 AND person = $13 AND files = $14 AND sent_to IS NOT DISTINCT FROM $15`,
    [organization.id, mailbox, pattern, subject, newsletter, on, standingIn, having && JSON.stringify(having), afterDays, effect, afterHours, machine, person, files ?? false, sentTo ?? null],
  ));

/** Takes a line away if it still gives what it gave: one somebody wrote since, of the same conditions and mailbox, stays. */
export const forgetLineGiving = async (db: Sql, id: number, gives: Gives): Promise<void> =>
  void (await db.run('DELETE FROM sorting_lines WHERE id = $1 AND gives_json::jsonb = $2::jsonb', [id, JSON.stringify(gives)]));

/** The domain a line names, as the index of the lines keeps it (migration 0031). */
const DOMAIN = "split_part(l.pattern, '@', 2)";

/** The lines that hold for a mailbox and name one of these domains, or speak of anyone, whoever sees them: what a fetch of it looks at, for who began the threads it starts. */
export const linesHoldingFor = async (db: Sql, mailboxId: number, domains: string[]): Promise<Line[]> =>
  (await db.query<LineRow>(
    `SELECT ${LINE} FROM sorting_lines l JOIN accounts a ON a.org_id = l.org_id WHERE a.id = $1 AND (l.account_id IS NULL OR l.account_id = a.id) AND (l.pattern IS NULL OR ${DOMAIN} = ANY($2::text[]))`,
    [mailboxId, domains],
  )).map(lineWritten);

/** The lines on a stay, or the cases of the effects in the mailbox, that hold for a mailbox, whoever sees them (decisions 0099, 0100). */
export const linesOn = async (db: Sql, mailboxId: number, on: 'stay' | 'in'): Promise<Line[]> =>
  (await db.query<LineRow>(`SELECT ${LINE} FROM sorting_lines l JOIN accounts a ON a.org_id = l.org_id WHERE a.id = $1 AND l.on_event = $2 AND (l.account_id IS NULL OR l.account_id = a.id) ORDER BY l.id`, [mailboxId, on])).map(lineOf);

/** Forgets every line of an organisation, those of one mailbox with those for every mailbox. */
export const forgetLines = async (db: Sql, organizationId: number): Promise<void> => void (await db.run('DELETE FROM sorting_lines WHERE org_id = $1', [organizationId]));
