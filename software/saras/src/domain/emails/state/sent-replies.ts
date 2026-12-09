// State: a reply handed to the mailbox as sent, kept as an email of the thread of the one it answers
// (decision 0042), so that the thread holds it and the Sent folder gives it back as the same.
import type { Sql } from '../../../tooling/db.ts';
import type { EmailRow } from '../../model/email.ts';

/** A reply handed to the mailbox as sent, kept as an email of the thread of the one it answers (decision 0042): from the mailbox, to whom it went, with the Message-ID it carries. Its number. */
export async function keepSent(tx: Sql, { mailbox, row, to, cc, subject, text, html, messageId, sentAt }: { mailbox: { id: number; email: string; display_name: string }; row: EmailRow; to: string[]; cc: string[]; subject: string; text: string; html: string; messageId: string; sentAt: Date }): Promise<number> {
  const addresses = (list: string[]): string => JSON.stringify(list.map((address) => ({ name: '', address })));
  const kept = await tx.one<{ id: number }>(
    `INSERT INTO emails
       (account_id, folder, provider_id, message_id, thread_id, refs, in_reply_to, from_name, from_addr, reply_to, to_json, cc_json,
        subject, date, body_text, attachments_json, body_html, attributes_json, headers_json, thread_ref)
     VALUES ($1, 'sent', $2, $2, $3, $4, $5, $6, $7, '', $8, $9, $10, $11, $12, '[]', $13, '{}', '{}', $14)
     RETURNING id`,
    [mailbox.id, messageId, row.thread_id ?? '', [row.refs, row.message_id].filter(Boolean).join(' '), row.message_id ?? '', mailbox.display_name ?? '', mailbox.email,
      addresses(to), addresses(cc), subject, sentAt.toISOString(), text, html, row.thread_ref],
  );
  return kept!.id;
}
