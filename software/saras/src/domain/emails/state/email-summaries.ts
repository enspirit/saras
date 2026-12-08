// State: the emails a member may see, as a list shows them and as it counts them.
import type { EmailStatus, EmailSummary, View } from '../../../../shared/email.ts';
import type { Sql } from '../../../tooling/db.ts';
import { RECEIVED, received } from '../computations/conditions.ts';
import type { Conditions } from '../computations/conditions.ts';
import { boxConditions, wordsOf } from '../computations/search.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';
import type { Actor } from '../../world.ts';

/** The emails a member may see, among those of their organisation's mailboxes they may use: parameters $1 and $2. */
export const SEEN_BY_MEMBER = `FROM emails e JOIN threads t ON t.id = e.thread_ref JOIN accounts a ON a.id = e.account_id WHERE ${mayUse('$1', '$2')}`;

/** The start of an email's text; or, with a word searched, its text from a little before where that word first is. */
const snippetOf = (n: number | null): string =>
  n === null ? 'substr(e.body_text, 1, 160)' : `substr(e.body_text, greatest(1, strpos(lower(e.body_text), lower($${n})) - 40), 160)`;

/** The 200 most recent emails a member may see that meet these conditions (the oldest first when `oldestFirst`), whose parameters are numbered from $3; their snippet around `around`, when said. */
export async function emailSummaries(db: Sql, { member, organization }: Actor, { sql, params }: Conditions, around = '', oldestFirst = false): Promise<EmailSummary[]> {
  const emails = await db.query<Omit<EmailSummary, 'date' | 'attributes'> & { date: Date; attributesJson: string }>(
    `SELECT e.id, e.from_name AS "fromName", e.from_addr AS "fromAddr", e.subject, e.date, t.status,
            e.sent, ${snippetOf(around ? 3 + params.length : null)} AS snippet, a.email AS mailbox, a.shared, e.attributes_json AS "attributesJson",
            (SELECT r.mode FROM replies r WHERE r.email_id = e.id ORDER BY r.id DESC LIMIT 1) AS "replyMode"
     ${[SEEN_BY_MEMBER, ...sql].join(' AND ')}
     ORDER BY e.date ${oldestFirst ? 'ASC' : 'DESC'} LIMIT 200`,
    [organization.id, member.id, ...params, ...(around ? [around] : [])],
  );
  return emails.map(({ attributesJson, ...email }) => ({ ...email, date: email.date.toISOString(), attributes: JSON.parse(attributesJson) }));
}

/** The 200 most recent emails received of a box, or of every box, as searched: their snippets around the first word searched. */
export const emailsOfBox = (db: Sql, actor: Actor, view: Pick<View, 'box' | 'search'>): Promise<EmailSummary[]> =>
  emailSummaries(db, actor, received(boxConditions(view)), wordsOf(view.search ?? '')[0]);

/** A query naming the emails that meet these conditions among those the member may see: its $1 and $2 are the organisation and the member. */
export const idsMeeting = ({ sql }: Conditions): string => `SELECT e.id ${[SEEN_BY_MEMBER, ...sql].join(' AND ')}`;

/** How many of the emails a member may see meet these conditions, whose parameters are numbered from $3. */
export async function countMeeting(db: Sql, { member, organization }: Actor, { sql, params }: Conditions): Promise<number> {
  const counted = await db.one<{ n: number }>(`SELECT count(*)::int AS n ${[SEEN_BY_MEMBER, ...sql].join(' AND ')}`, [organization.id, member.id, ...params]);
  return counted?.n ?? 0;
}

/** How many of the emails a member may see meet each of these sets of conditions, in one read: their parameters are numbered one set after the other, from $3. */
export async function countsMeeting(db: Sql, { member, organization }: Actor, each: Conditions[]): Promise<number[]> {
  if (!each.length) return [];
  const counts = each.map(({ sql }, index) => `(count(*) FILTER (WHERE ${sql.join(' AND ') || 'TRUE'}))::int AS "${index}"`);
  const counted = await db.one<Record<string, number>>(`SELECT ${counts.join(', ')} ${SEEN_BY_MEMBER}`, [organization.id, member.id, ...each.flatMap(({ params }) => params)]);
  return each.map((_, index) => counted?.[index] ?? 0);
}

/** How many of the emails a member may see, and that were received, stand in each status. */
export const countsPerStatus = (db: Sql, { member, organization }: Actor): Promise<{ status: EmailStatus; n: number }[]> =>
  db.query(`SELECT t.status, count(*)::int AS n ${SEEN_BY_MEMBER} AND ${RECEIVED} GROUP BY t.status`, [organization.id, member.id]);
