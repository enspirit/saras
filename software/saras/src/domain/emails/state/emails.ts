// State: the emails saras keeps, each in its thread, and where that thread stands.
import type { Sql } from '../../../tooling/db.ts';
import type { Side } from '../../../../shared/email.ts';
import type { EmailRow } from '../../model/email.ts';
import { Refusal } from '../../refusal.ts';
import type { Actor } from '../../world.ts';
import { withinBoard } from '../../boards/computations/within-board.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';
import { SIDES, firstFirst, us } from '../computations/sides.ts';

/** Where an email stands and the values of its attributes are its thread's: its queries join the thread as `t`, and select what it holds. */
export const THREAD_OF_EMAIL = 'JOIN threads t ON t.id = e.thread_ref';
export const HELD_BY_THREAD = 't.status, t.status_rule, t.attributes_json';

/** An email row joined with the address of the mailbox it belongs to. */
export type OwnedEmailRow = EmailRow & { side: Side; account_email: string; account_shared: boolean; account_kind: string };

/** The email with this number, if the member may use its mailbox, and it is on the board of the key they ask with, if any. Refused as not found otherwise: what one may not see does not exist. */
/** `also`: more columns, read with it in the same statement. */
export async function emailFor<Also = unknown>(db: Sql, actor: Actor, id: unknown, also = ''): Promise<OwnedEmailRow & Also> {
  const within = withinBoard(actor, 4);
  const row = await db.one<OwnedEmailRow & Also>(
    `SELECT e.*, ${SIDES.side('e')} AS side, ${HELD_BY_THREAD}, a.email AS account_email, a.shared AS account_shared, a.kind AS account_kind${also ? `, ${also}` : ''} FROM emails e ${THREAD_OF_EMAIL} JOIN accounts a ON a.id = e.account_id WHERE ${[`e.id = $3 AND ${mayUse('$1', '$2')}`, ...within.sql].join(' AND ')}`,
    [actor.organization.id, actor.member.id, Number(id) || 0, ...within.params],
  );
  if (!row) throw new Refusal('notFound', 'emails.notFound');
  return row;
}

/** The email that starts a thread, its first one (sides.ts), whole. */
export const firstEmailOf = async (db: Sql, thread: number): Promise<EmailRow> =>
  (await db.one<EmailRow>(`SELECT y.* FROM emails y WHERE y.thread_ref = $1 ORDER BY ${firstFirst('y')} LIMIT 1`, [thread]))!;

/**
 * The emails a proposal is to be written for: the newest of each thread that stands in our camp, when it was received (a reply sent
 * after it leaves nothing to propose), has content, and has neither a proposal nor a reply yet. Most recent first.
 */
export const emailsAwaitingProposal = (db: Sql, mailboxId: number, limit: number): Promise<EmailRow[]> =>
  db.query<EmailRow>(
    `SELECT e.*, ${HELD_BY_THREAD} FROM emails e ${THREAD_OF_EMAIL}
     WHERE e.account_id = $1 AND t.status = 'ours' AND NOT ${us('e')} AND e.body_text != ''
       AND NOT EXISTS (SELECT 1 FROM emails n WHERE n.thread_ref = e.thread_ref AND (n.date, n.id) > (e.date, e.id))
       AND NOT EXISTS (SELECT 1 FROM proposals d WHERE d.email_id = e.id)
       AND NOT EXISTS (SELECT 1 FROM replies r WHERE r.email_id = e.id)
     ORDER BY e.date DESC LIMIT $2`,
    [mailboxId, limit],
  );

/** Where a member puts the thread of an email: no rule put it there. */
export const sortByMember = async (db: Sql, emailId: number, status: string): Promise<void> =>
  void (await db.run(`UPDATE threads t SET status = $1, status_rule = NULL FROM emails e WHERE e.id = $2 AND t.id = e.thread_ref`, [status, emailId]));

/** The value a member gives the thread of an email for an attribute, kept with its others. */
export const keepValue = async (db: Sql, emailId: number, key: string, value: string): Promise<void> =>
  void (await db.run(`UPDATE threads t SET attributes_json = (t.attributes_json::jsonb || $1::jsonb)::text FROM emails e WHERE e.id = $2 AND t.id = e.thread_ref`, [JSON.stringify({ [key]: { value } }), emailId]));

/** The title a member gives the thread of an email, in the place of its subject; none takes it away. */
export const nameThreadOf = async (db: Sql, emailId: number, title: string | null): Promise<void> =>
  void (await db.run(`UPDATE threads t SET title = $1 FROM emails e WHERE e.id = $2 AND t.id = e.thread_ref`, [title, emailId]));

/** Takes away the value the thread of an email has for an attribute. */
export const forgetValue = async (db: Sql, emailId: number, key: string): Promise<void> =>
  void (await db.run(`UPDATE threads t SET attributes_json = (t.attributes_json::jsonb - $1)::text FROM emails e WHERE e.id = $2 AND t.id = e.thread_ref`, [key, emailId]));

/**
 * Erases the content of the emails older than this many days: their proposals, the text of the
 * replies sent to them, then their own text and HTML. What waits to be sent for one is not theirs
 * to lose: a draft goes when it is itself that old, as the files attached to it do (files-to-send.ts), and a reply that is leaving leaves as it was
 * written. Returns how many emails lost their text.
 */
export async function eraseContentOlderThan(db: Sql, days: number): Promise<number> {
  const old = `(SELECT id FROM emails WHERE date < now() - make_interval(days => $1))`;
  await db.run(`DELETE FROM proposals WHERE email_id IN ${old}`, [days]);
  await db.run(`UPDATE replies SET ai_text = NULL, final_text = '', final_html = '' WHERE mode = 'sent' AND email_id IN ${old}`, [days]);
  await db.run(`DELETE FROM replies WHERE mode = 'draft' AND sent_at < now() - make_interval(days => $1) AND email_id IN ${old}`, [days]);
  return db.run(`UPDATE emails SET body_text = '', body_html = '' WHERE (body_text != '' OR body_html != '') AND date < now() - make_interval(days => $1)`, [days]);
}
