// State: the forwards a rule asks of the emails that start conversations (decision 0154). Each is a new email that leaves at once,
// written as the member who wrote the rule, kept where a new email is (`replies`, decision 0078), and that says which email it
// forwards: its files are read from that email's mailbox as it is handed over, and wait nowhere before.
import type { StepKey } from '../../../../shared/workflow.ts';
import type { Sql } from '../../../tooling/db.ts';

/** The email that starts a thread to forward, with what the forward says of it, and who forwards it, in their language. */
export interface ToForward {
  thread: number;
  emailId: number;
  orgId: number;
  mailboxAddress: string;
  by: number;
  language: string;
  fromName: string;
  fromAddr: string;
  date: Date;
  subject: string;
  to: string;
  cc: string;
  bodyText: string;
}

/** The first email of each of these threads of a mailbox, as the member who forwards it writes it. One statement. */
export const toForward = (db: Sql, mailboxId: number, forwards: { thread: number; by: number }[]): Promise<ToForward[]> =>
  db.query<ToForward>(
    `SELECT x.thread, f.id AS "emailId", a.org_id AS "orgId", a.email AS "mailboxAddress", u.id AS by, u.language, f.from_name AS "fromName", f.from_addr AS "fromAddr",
            f.date, f.subject, f.to_json AS to, f.cc_json AS cc, f.body_text AS "bodyText"
     FROM unnest($2::int[], $3::int[]) AS x(thread, by)
     JOIN accounts a ON a.id = $1 JOIN users u ON u.id = x.by
     JOIN LATERAL (SELECT e.* FROM emails e WHERE e.thread_ref = x.thread AND e.account_id = $1 ORDER BY e.date, e.id LIMIT 1) f ON true`,
    [mailboxId, forwards.map((f) => f.thread), forwards.map((f) => f.by)],
  );

/** A forward, as it leaves: from which mailbox, what it says, to whom, the step its thread begins in, its Message-ID, the email it forwards. */
export interface Forwarding {
  orgId: number;
  by: number;
  mailboxId: number;
  subject: string;
  html: string;
  to: string;
  step: StepKey;
  messageId: string;
  emailId: number;
}

/** Begins a forward that leaves now: the clock hands it over at its next turn (DeliverDueNewEmails). */
export const beginForward = async (tx: Sql, f: Forwarding): Promise<void> =>
  void (await tx.run(
    `INSERT INTO replies (org_id, user_id, account_id, subject, final_text, final_html, to_json, cc_json, bcc_json, begins_in, attributes_json, mode, sent_at, leaves_at, message_id, forwards_email_id)
     VALUES ($1, $2, $3, $4, '', $5, $6, '[]', '[]', $7, '{}', 'leaving', now(), now(), $8, $9)`,
    [f.orgId, f.by, f.mailboxId, f.subject, f.html, JSON.stringify([f.to]), f.step, f.messageId, f.emailId],
  ));

/** The email a forward forwards, as its mailbox finds it again: none once it is gone. */
export const forwardedEmail = (db: Sql, id: number): Promise<{ provider_id: string; folder: string; date: Date; attachments_json: string } | undefined> =>
  db.one('SELECT provider_id, folder, date, attachments_json FROM emails WHERE id = $1', [id]);
