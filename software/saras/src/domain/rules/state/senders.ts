// State: the lines of the senders, a rule of the organisation (decision 0071). A member sees those that hold for every mailbox and
// those of the mailboxes they may use.
import type { Sql } from '../../../tooling/db.ts';
import { Refusal } from '../../refusal.ts';
import type { Actor } from '../../world.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';
import type { Line } from '../computations/senders.ts';

interface LineRow {
  id: number;
  pattern: string;
  mailbox: number | null;
  gives_json: string;
}

const LINE = 'l.id, l.pattern, l.account_id AS mailbox, l.gives_json';
const SEEN = `l.org_id = $1 AND (l.account_id IS NULL OR l.account_id IN (SELECT a.id FROM accounts a WHERE ${mayUse('$1', '$2')}))`;
const lineOf = ({ gives_json, ...line }: LineRow): Line => ({ ...line, gives: JSON.parse(gives_json) });

/** The lines a member sees, in the order of their patterns. */
export const linesSeenBy = async (db: Sql, { member, organization }: Actor): Promise<Line[]> =>
  (await db.query<LineRow>(`SELECT ${LINE} FROM sender_lines l WHERE ${SEEN} ORDER BY l.pattern COLLATE "C", l.account_id NULLS FIRST`, [organization.id, member.id])).map(lineOf);

/** The line with this number, if the member sees it. Refused as not found otherwise: what one may not see does not exist. */
export async function lineFor(db: Sql, { member, organization }: Actor, id: number): Promise<Line> {
  const line = await db.one<LineRow>(`SELECT ${LINE} FROM sender_lines l WHERE ${SEEN} AND l.id = $3`, [organization.id, member.id, id]);
  if (!line) throw new Refusal('notFound', 'rules.notFound');
  return lineOf(line);
}

/** Keeps a line: one more, or what the one of this pattern and mailbox gives from now on. */
export async function keepLine(db: Sql, { member, organization }: Actor, { pattern, mailbox, gives }: Omit<Line, 'id'>): Promise<Line> {
  const kept = await db.one<LineRow>(
    `INSERT INTO sender_lines AS l (org_id, account_id, user_id, pattern, gives_json) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (org_id, COALESCE(account_id, 0), pattern) DO UPDATE SET gives_json = EXCLUDED.gives_json RETURNING ${LINE}`,
    [organization.id, mailbox, member.id, pattern, JSON.stringify(gives)],
  );
  return lineOf(kept!);
}

export const forgetLine = async (db: Sql, id: number): Promise<void> => void (await db.run('DELETE FROM sender_lines WHERE id = $1', [id]));

/** The lines that hold for a mailbox, whoever sees them: what a fetch of it looks at. */
export const linesHoldingFor = async (db: Sql, mailboxId: number): Promise<Line[]> =>
  (await db.query<LineRow>(
    `SELECT ${LINE} FROM sender_lines l JOIN accounts a ON a.org_id = l.org_id WHERE a.id = $1 AND (l.account_id IS NULL OR l.account_id = a.id)`,
    [mailboxId],
  )).map(lineOf);
