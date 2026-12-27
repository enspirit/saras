// State: the emails a member may see, as a list shows them and as a box counts them.
import type { EmailStatus, EmailSummary, View } from '../../../../shared/email.ts';
import type { Sql } from '../../../tooling/db.ts';
import { SIDES, received } from '../computations/sides.ts';
import { both } from '../computations/conditions.ts';
import type { Conditions } from '../computations/conditions.ts';
import { boxConditions, wordsOf } from '../computations/search.ts';
import { withinBoard } from '../../boards/computations/within-board.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';
import type { Actor } from '../../world.ts';

/** The emails a member may see, among those of their organisation's mailboxes they may use: parameters $1 and $2. */
export const SEEN_BY_MEMBER = `FROM emails e JOIN threads t ON t.id = e.thread_ref JOIN accounts a ON a.id = e.account_id WHERE ${mayUse('$1', '$2')}`;

/**
 * The text of an email (of the row `e`) as a line of a list tells it: without the addresses a mail program writes between angle
 * brackets after the words of a link, which read as markup and say nothing in a line.
 */
export const textTold = (e: string): string => `regexp_replace(${e}.body_text, '\\s*<(https?://|mailto:)[^<>\\s]*>', '', 'gi')`;

/** The start of an email's text as told; or, with a word searched, that text from a little before where that word first is. */
const snippetOf = (n: number | null): string =>
  n === null ? `substr(${textTold('e')}, 1, 160)` : `substr(${textTold('e')}, greatest(1, strpos(lower(${textTold('e')}), lower($${n})) - 40), 160)`;

/** The 200 most recent emails a member may see that meet these conditions (the oldest first when `oldestFirst`), whose parameters are numbered from $3; their snippet around `around`, when said. */
export async function emailSummaries(db: Sql, actor: Actor, asked: Conditions, around = '', oldestFirst = false): Promise<EmailSummary[]> {
  const { sql, params } = both(asked, withinBoard(actor, 3 + asked.params.length));
  const emails = await db.query<Omit<EmailSummary, 'date' | 'attributes'> & { date: Date; attributesJson: string }>(
    `SELECT e.id, e.from_name AS "fromName", e.from_addr AS "fromAddr", e.subject, t.title, e.date, t.status,
            e.sent, e.read, e.merged_from IS NOT NULL AS merged, ${SIDES.side('e')} AS side, ${snippetOf(around ? 3 + params.length : null)} AS snippet, a.email AS mailbox, a.shared, t.attributes_json AS "attributesJson",
            (SELECT r.mode FROM replies r WHERE r.email_id = e.id ORDER BY r.id DESC LIMIT 1) AS "replyMode"
     ${[SEEN_BY_MEMBER, ...sql].join(' AND ')}
     ORDER BY e.date ${oldestFirst ? 'ASC' : 'DESC'} LIMIT 200`,
    [actor.organization.id, actor.member.id, ...params, ...(around ? [around] : [])],
  );
  return emails.map(({ attributesJson, ...email }) => ({ ...email, date: email.date.toISOString(), attributes: JSON.parse(attributesJson) }));
}

/** The 200 most recent emails received of a box, or of every box, as searched: their snippets around the first word searched. */
export const emailsOfBox = (db: Sql, actor: Actor, view: Pick<View, 'box' | 'search'>): Promise<EmailSummary[]> =>
  emailSummaries(db, actor, received(boxConditions(view)), wordsOf(view.search ?? '')[0]);

/** A query naming the emails that meet these conditions among those the member may see: its $1 and $2 are the organisation and the member. */
export const idsMeeting = ({ sql }: Conditions): string => `SELECT e.id ${[SEEN_BY_MEMBER, ...sql].join(' AND ')}`;

/** How many of the emails a member may see, and that were received, stand in each status. */
export function countsPerStatus(db: Sql, actor: Actor): Promise<{ status: EmailStatus; n: number }[]> {
  const { sql, params } = received(withinBoard(actor, 3));
  return db.query(`SELECT t.status, count(*)::int AS n ${[SEEN_BY_MEMBER, ...sql].join(' AND ')} GROUP BY t.status`, [actor.organization.id, actor.member.id, ...params]);
}
