// State: the threads a member may see, as a box lists them and counts them. A thread stands where
// its status says, with the values of its attributes; it is titled by its first email, which says
// when it began, whether we began it and then to whom; it tells the text of its newest, who wrote it and when, and the one before it; and it is dated by the
// newest that is theirs, which is what orders a list: an answer of ours leaves its thread where it was. The reply said of it is that
// of the email a reply answers, and so is the proposal the AI wrote. Whose an email is, is the central module's to say (computations/sides.ts).
import type { EmailStatus, ThreadSummary } from '../../../../shared/email.ts';
import type { Sql } from '../../../tooling/db.ts';
import { SIDES, answeredFirst, beginsOurs, firstFirst } from '../computations/sides.ts';
import { proposedOf, replyModeOf } from '../computations/waiting.ts';
import type { Conditions } from '../computations/conditions.ts';
import type { Actor } from '../../world.ts';
import { SEEN_BY_MEMBER, textTold } from './email-summaries.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';

/** The threads holding an email the member may see and that meets these conditions, whose parameters are numbered from $3. */
const threadsMeeting = ({ sql }: Conditions): string => `SELECT e.thread_ref ${[SEEN_BY_MEMBER, ...sql].join(' AND ')}`;

/** When a thread was last written in by somebody else; by us, when nobody else wrote in it. A list is ordered by it. */
export const LAST_HEARD = 'COALESCE(r.date, n.date)';

/**
 * Whether what waits to be sent for the newest email a thread received (l) is as the AI wrote it with a prompt: its draft, when it has one
 * and nobody changed the proposal it started from; with no draft, the latest proposal put forward for it. Typos checked and a style improved are a member's text.
 */
const AS_THE_AI_WROTE = `COALESCE(
  (SELECT NOT d.was_edited AND p.id IS NOT NULL AND COALESCE(p.action, 'prompt') = 'prompt' FROM replies d LEFT JOIN proposals p ON p.id = d.proposal_id WHERE d.email_id = l.id AND d.mode = 'draft'),
  ${proposedOf('l.id')},
  FALSE)`;

/** The email before the newest of a thread (p), as its card says it: who wrote it, whether it is ours, how it starts; none in a thread of one email. */
const PREVIOUS = `CASE WHEN p.id IS NULL THEN NULL ELSE json_build_object(
  'fromName', p.from_name, 'fromAddr', p.from_addr, 'isOurs', ${SIDES.ours('p')}, 'snippet', substr(${textTold('p')}, 1, 160)) END`;

/** Each thread as a line of a box: its title, who began it, when, whether that is us and to whom it then went, from its first email; its text from its newest, with who wrote that one, when, and whether it is ours, and the one before it; its date, when somebody else last wrote; its reply from the newest it received, and whether what waits for that one is as the AI wrote it; its standing, its attributes and its count; and how many of its emails are unread. */
export const THREAD_LINE = `SELECT t.id, l.id AS "emailId", f.from_name AS "fromName", f.from_addr AS "fromAddr", f.subject, t.title, f.date AS started, ${beginsOurs('f')} AS "firstIsOurs", f.to_json AS "toJson", ${LAST_HEARD} AS date, t.status,
  substr(${textTold('n')}, 1, 160) AS snippet, n.from_name AS "lastFromName", n.from_addr AS "lastFromAddr", n.date AS "lastDate", ${SIDES.ours('n')} AS "lastIsOurs", a.email AS mailbox, a.shared,
  t.attributes_json AS "attributesJson",
  ${replyModeOf('l.id')} AS "replyMode",
  ${AS_THE_AI_WROTE} AS proposed,
  (SELECT count(*)::int FROM emails x WHERE x.thread_ref = t.id) AS messages,
  (SELECT count(*)::int FROM emails x WHERE x.thread_ref = t.id AND NOT x.read) AS unread,
  ${PREVIOUS} AS previous
  FROM threads t
  JOIN accounts a ON a.id = t.account_id
  JOIN LATERAL (SELECT y.* FROM emails y WHERE y.thread_ref = t.id ORDER BY y.date DESC, y.id DESC LIMIT 1) n ON TRUE
  JOIN LATERAL (SELECT y.* FROM emails y WHERE y.thread_ref = t.id ORDER BY ${answeredFirst('y')} LIMIT 1) l ON TRUE
  JOIN LATERAL (SELECT y.* FROM emails y WHERE y.thread_ref = t.id ORDER BY ${firstFirst('y')} LIMIT 1) f ON TRUE
  JOIN LATERAL (SELECT max(y.date) AS date FROM emails y WHERE y.thread_ref = t.id AND NOT ${SIDES.ours('y')}) r ON TRUE
  LEFT JOIN LATERAL (SELECT y.* FROM emails y WHERE y.thread_ref = t.id ORDER BY y.date DESC, y.id DESC OFFSET 1 LIMIT 1) p ON TRUE`;

/** What a thread line dates: when it began, when somebody else last wrote in it, when its newest email was written. */
type Dated = 'started' | 'date' | 'lastDate';

/** The threads a member may see that somebody else wrote in most recently, 200 unless `shown` says fewer, among those holding an email meeting these conditions, parameters numbered from $3. */
export async function threadSummaries(db: Sql, { member, organization }: Actor, conditions: Conditions, shown = 200): Promise<ThreadSummary[]> {
  const rows = await db.query<ThreadLine>(
    `${THREAD_LINE} WHERE t.id IN (${threadsMeeting(conditions)}) ORDER BY ${LAST_HEARD} DESC, t.id DESC LIMIT ${Math.min(Math.trunc(shown), 200)}`,
    [organization.id, member.id, ...conditions.params],
  );
  return rows.map(threadOfLine);
}

/** A line of THREAD_LINE as a row, or as JSON, which says its dates as text. */
export type ThreadLine = Omit<ThreadSummary, Dated | 'attributes' | 'firstTo'> & Record<Dated, Date | string> & { attributesJson: string; toJson: string };

const iso = (date: Date | string): string => new Date(date).toISOString();

/** A thread as a line of THREAD_LINE tells it. */
export const threadOfLine = ({ attributesJson, toJson, ...thread }: ThreadLine): ThreadSummary =>
  ({ ...thread, firstTo: JSON.parse(toJson || '[]'), started: iso(thread.started), date: iso(thread.date), lastDate: iso(thread.lastDate), attributes: JSON.parse(attributesJson) });

/**
 * How many threads a member may see hold an email meeting each of these sets of conditions, in one read: their parameters are numbered one set
 * after the other, from $3; or, `among` given, after its own, and only the emails that meet it are read.
 */
export async function countThreadsMeeting(db: Sql, { member, organization }: Actor, each: Conditions[], among: Conditions = { sql: [], params: [] }): Promise<number[]> {
  if (!each.length) return [];
  const counts = each.map(({ sql }, index) => `(count(DISTINCT e.thread_ref) FILTER (WHERE ${sql.join(' AND ') || 'TRUE'}))::int AS "${index}"`);
  const counted = await db.one<Record<string, number>>(`SELECT ${counts.join(', ')} ${[SEEN_BY_MEMBER, ...among.sql].join(' AND ')}`, [organization.id, member.id, ...among.params, ...each.flatMap(({ params }) => params)]);
  return each.map((_, index) => counted?.[index] ?? 0);
}

/** How many threads a member may see meet each of these sets of conditions on the thread alone, parameters numbered one set after the other from $3: no email is read. */
export async function countThreads(db: Sql, { member, organization }: Actor, each: Conditions[]): Promise<number[]> {
  if (!each.length) return [];
  const counts = each.map(({ sql }, index) => `(count(*) FILTER (WHERE ${sql.join(' AND ') || 'TRUE'}))::int AS "${index}"`);
  const counted = await db.one<Record<string, number>>(`SELECT ${counts.join(', ')} FROM threads t JOIN accounts a ON a.id = t.account_id WHERE ${mayUse('$1', '$2')}`, [organization.id, member.id, ...each.flatMap(({ params }) => params)]);
  return each.map((_, index) => counted?.[index] ?? 0);
}

/** How many threads a member may see stand in each status. */
export const threadCountsPerStatus = (db: Sql, { member, organization }: Actor): Promise<{ status: EmailStatus; n: number }[]> =>
  db.query(`SELECT t.status, count(*)::int AS n FROM threads t WHERE t.id IN (${threadsMeeting({ sql: [], params: [] })}) GROUP BY t.status`, [organization.id, member.id]);
