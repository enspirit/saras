// State: whether the emails a member may see are read (decision 0112). An email is read for everyone who may use its mailbox, as the
// mailbox flags it: a member marks it, and its mailbox is told then. What the mailbox sent is read, and stays so.
import type { Sql } from '../../../tooling/db.ts';
import { Refusal } from '../../refusal.ts';
import type { Actor } from '../../world.ts';
import { SEEN_BY_MEMBER } from './email-summaries.ts';

/** An email just marked, as its mailbox finds it: in which mailbox and folder, by its Message-ID or the number its host gives it. */
export interface Marked {
  mailbox: number;
  messageId: string | null;
  providerId: string;
}

/** Refused as not found, unless the member may see every one of these emails: what one may not see does not exist. */
async function seesEach(db: Sql, { member, organization }: Actor, ids: number[]): Promise<void> {
  const seen = await db.query<{ id: number }>(`SELECT e.id ${SEEN_BY_MEMBER} AND e.id = ANY($3::int[])`, [organization.id, member.id, ids]);
  if (seen.length !== ids.length) throw new Refusal('notFound', 'emails.notFound');
}

/** Marks these emails read, or unread, where they are not yet, but what the mailbox sent: those that changed, as their mailbox finds them. */
export async function markRead(db: Sql, actor: Actor, ids: number[], read: boolean): Promise<Marked[]> {
  await seesEach(db, actor, ids);
  return db.query<Marked>(
    `UPDATE emails SET read = $2 WHERE id = ANY($1::int[]) AND read <> $2 AND NOT sent
     RETURNING account_id AS mailbox, message_id AS "messageId", provider_id AS "providerId"`,
    [ids, read],
  );
}
