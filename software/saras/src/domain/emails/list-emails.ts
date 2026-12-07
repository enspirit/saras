// ListEmails — observation: the 200 most recent emails of a box (or of every box) a member may
// see, as searched, with how many each box holds.
import type { EmailStatus, EmailsOfBox } from '../../../shared/email.ts';
import type { Sql } from '../../tooling/db.ts';
import { countsPerBox } from '../computations/boxes.ts';
import { viewGiven } from '../computations/selection.ts';
import { operation } from '../operation.ts';
import { mayUse } from '../state/mailboxes.ts';
import type { Actor } from '../world.ts';
import { emailsOfView } from './email-summaries.ts';

const perStatus = (db: Sql, { member, organization }: Actor): Promise<{ status: EmailStatus; n: number }[]> =>
  db.query(`SELECT e.status, count(*)::int AS n FROM emails e JOIN accounts a ON a.id = e.account_id WHERE ${mayUse('$1', '$2')} GROUP BY e.status`, [organization.id, member.id]);

export const listEmails = operation({
  name: 'ListEmails',
  call: async ({ db }, actor: Actor, box: unknown, search: unknown): Promise<EmailsOfBox> => ({
    emails: await emailsOfView(db, actor, viewGiven({ box, search })),
    counts: countsPerBox(await perStatus(db, actor)),
  }),
});
