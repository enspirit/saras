// State: the threads a member may see, as a box lists them and counts them. A thread stands where
// its status says, with the values of its attributes; it is titled by its first email and dated by
// its newest; the reply said of it is that of the newest email it received, the one a reply answers.
import type { EmailStatus, ThreadSummary } from '../../../../shared/email.ts';
import type { Sql } from '../../../tooling/db.ts';
import type { Conditions } from '../computations/conditions.ts';
import type { Actor } from '../../world.ts';
import { SEEN_BY_MEMBER } from './email-summaries.ts';

/** The threads holding an email the member may see and that meets these conditions, whose parameters are numbered from $3. */
const threadsMeeting = ({ sql }: Conditions): string => `SELECT e.thread_ref ${[SEEN_BY_MEMBER, ...sql].join(' AND ')}`;

/** Each thread as a line of a box: its title and who began it, from its first email; its date and text from its newest; its reply from the newest it received; its standing, its attributes and its count. */
const THREAD_LINE = `SELECT t.id, l.id AS "emailId", f.from_name AS "fromName", f.from_addr AS "fromAddr", f.subject, n.date, t.status,
  substr(n.body_text, 1, 160) AS snippet, a.email AS mailbox, a.shared,
  t.attributes_json AS "attributesJson",
  (SELECT r.mode FROM replies r WHERE r.email_id = l.id ORDER BY r.id DESC LIMIT 1) AS "replyMode",
  (SELECT count(*)::int FROM emails x WHERE x.thread_ref = t.id) AS messages
  FROM threads t
  JOIN accounts a ON a.id = t.account_id
  JOIN LATERAL (SELECT y.* FROM emails y WHERE y.thread_ref = t.id ORDER BY y.date DESC, y.id DESC LIMIT 1) n ON TRUE
  JOIN LATERAL (SELECT y.* FROM emails y WHERE y.thread_ref = t.id ORDER BY y.sent ASC, y.date DESC, y.id DESC LIMIT 1) l ON TRUE
  JOIN LATERAL (SELECT y.* FROM emails y WHERE y.thread_ref = t.id ORDER BY y.date ASC, y.id ASC LIMIT 1) f ON TRUE`;

/** The 200 most recent threads a member may see that hold an email meeting these conditions, parameters numbered from $3. */
export async function threadSummaries(db: Sql, { member, organization }: Actor, conditions: Conditions): Promise<ThreadSummary[]> {
  const rows = await db.query<Omit<ThreadSummary, 'date' | 'attributes'> & { date: Date; attributesJson: string }>(
    `${THREAD_LINE} WHERE t.id IN (${threadsMeeting(conditions)}) ORDER BY n.date DESC LIMIT 200`,
    [organization.id, member.id, ...conditions.params],
  );
  return rows.map(({ attributesJson, ...thread }) => ({ ...thread, date: thread.date.toISOString(), attributes: JSON.parse(attributesJson) }));
}

/** How many threads a member may see hold an email meeting each of these sets of conditions, in one read: their parameters are numbered one set after the other, from $3. */
export async function countThreadsMeeting(db: Sql, { member, organization }: Actor, each: Conditions[]): Promise<number[]> {
  if (!each.length) return [];
  const counts = each.map(({ sql }, index) => `(count(DISTINCT e.thread_ref) FILTER (WHERE ${sql.join(' AND ') || 'TRUE'}))::int AS "${index}"`);
  const counted = await db.one<Record<string, number>>(`SELECT ${counts.join(', ')} ${SEEN_BY_MEMBER}`, [organization.id, member.id, ...each.flatMap(({ params }) => params)]);
  return each.map((_, index) => counted?.[index] ?? 0);
}

/** How many threads a member may see stand in each status. */
export const threadCountsPerStatus = (db: Sql, { member, organization }: Actor): Promise<{ status: EmailStatus; n: number }[]> =>
  db.query(`SELECT t.status, count(*)::int AS n FROM threads t WHERE t.id IN (${threadsMeeting({ sql: [], params: [] })}) GROUP BY t.status`, [organization.id, member.id]);
