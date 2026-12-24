// State: a reply handed to the mailbox as sent, kept as an email of the thread of the one it answers
// (decision 0042), so that the thread holds it. The folder the mailbox keeps what it sent in gives
// it back with the same Message-ID, and it is not kept twice (keepFetched).
import type { Sql } from '../../../tooling/db.ts';
import type { EmailRow } from '../../model/email.ts';
import type { SentAs } from '../../model/mailbox.ts';

/** What was sent: from which mailbox, in answer to which email, to whom, and what the sent message carries. */
export interface Sent {
  mailbox: { id: number; email: string; display_name: string };
  row: EmailRow;
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  text: string;
  html: string;
  sentAs: SentAs;
  sentAt: Date;
  /** The files it carried: the name, type and size of each, as JSON. */
  attachments: string;
}

/** Addresses as an email keeps them, with no name: those what we sent went to. */
export const addresses = (list: string[]): string => JSON.stringify(list.map((address) => ({ name: '', address })));

/** Keeps a sent reply as an email of the thread of the one it answers, the one it came with when that was merged into another (the database puts it there, decision 0157), unless the mailbox's own copy of it is kept already. */
export async function keepSent(tx: Sql, { mailbox, row, to, cc, bcc, subject, text, html, sentAs, sentAt, attachments }: Sent): Promise<void> {
  await tx.run(
    `INSERT INTO emails
       (account_id, folder, provider_id, message_id, thread_id, refs, in_reply_to, from_name, from_addr, to_json, cc_json,
        subject, date, body_text, body_html, thread_ref, sent, bcc_json, attachments_json)
     SELECT $1, 'sent', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, true, $16, $17
     WHERE NOT EXISTS (SELECT 1 FROM emails k WHERE k.account_id = $1 AND k.message_id = $3 AND k.sent)`,
    [mailbox.id, sentAs.providerId ?? sentAs.messageId, sentAs.messageId, row.thread_id ?? '', [row.refs, row.message_id].filter(Boolean).join(' '), row.message_id ?? '', mailbox.display_name ?? '', mailbox.email,
      addresses(to), addresses(cc), subject, sentAt.toISOString(), text, html, row.merged_from ?? row.thread_ref, addresses(bcc), attachments],
  );
}
