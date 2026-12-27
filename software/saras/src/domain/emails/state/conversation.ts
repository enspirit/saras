// State: the emails of one thread with their text, as who reads the whole conversation at once is told them.
import type { Sql } from '../../../tooling/db.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';
import type { EmailRow } from '../../model/email.ts';
import type { Actor } from '../../world.ts';
import { SIDES } from '../computations/sides.ts';

/** An email of a conversation, without its HTML. */
export type EmailOfConversation = Pick<EmailRow, 'id' | 'from_name' | 'from_addr' | 'to_json' | 'cc_json' | 'date' | 'body_text' | 'attachments_json'> & { ours: boolean };

/** The emails of a thread a member may see, the oldest first: the 200 most recent of a longer one. */
export const conversationOf = async (db: Sql, { member, organization }: Actor, thread: number): Promise<EmailOfConversation[]> =>
  (await db.query<EmailOfConversation>(
    `SELECT e.id, e.from_name, e.from_addr, e.to_json, e.cc_json, e.date, e.body_text, e.attachments_json, ${SIDES.ours('e')} AS ours
       FROM emails e JOIN accounts a ON a.id = e.account_id WHERE e.thread_ref = $3 AND ${mayUse('$1', '$2')} ORDER BY e.date DESC, e.id DESC LIMIT 200`,
    [organization.id, member.id, thread],
  )).reverse();
