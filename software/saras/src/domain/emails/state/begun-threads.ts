// State: a thread one of us began, with an email that answers none (decision 0072). When that email
// left, it is kept as the first of a thread of its mailbox, which stands where the workflow says a
// thread of ours begins. The thread is known by what the answers to it will name: the thread of
// the host when it says one, else the Message-ID the email left with. The folder the mailbox keeps
// what it sent in gives the email back with the same Message-ID, and it is not kept twice (keepFetched).
import type { Sql } from '../../../tooling/db.ts';
import type { SentAs } from '../../model/mailbox.ts';

/** What left: from which mailbox, what it says and to whom, and what the sent message carries. */
export interface Begun {
  mailbox: { id: number; email: string; display_name: string };
  status: string;
  /** The values the thread begins with, as a thread keeps them. */
  values: string;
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

const addresses = (list: string[]): string => JSON.stringify(list.map((address) => ({ name: '', address })));

/** The thread the email begins, by its key: a thread of that key is the one, where the mailbox's own copy came first. */
async function threadBegun(tx: Sql, mailboxId: number, key: string, status: string, values: string): Promise<number> {
  const thread = await tx.one<{ id: number }>(
    `INSERT INTO threads (account_id, key, status, attributes_json) VALUES ($1, $2, $3, $4) ON CONFLICT (account_id, key) DO UPDATE SET key = EXCLUDED.key RETURNING id`,
    [mailboxId, key, status, values],
  );
  return Number(thread!.id);
}

/** Keeps the email that left as the first of the thread it begins. Returns its number, and its thread's. */
export async function keepBegun(tx: Sql, { mailbox, status, values, to, cc, bcc, subject, text, html, sentAs, sentAt, attachments }: Begun): Promise<{ emailId: number; threadId: number }> {
  const thread = await threadBegun(tx, mailbox.id, sentAs.threadId ? `p:${sentAs.threadId}` : `m:${sentAs.messageId}`, status, values);
  const kept = await tx.one<{ id: number }>(
    `INSERT INTO emails
       (account_id, folder, provider_id, message_id, thread_id, from_name, from_addr, to_json, cc_json, subject, date, body_text, body_html, thread_ref, sent, bcc_json, attachments_json)
     VALUES ($1, 'sent', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, true, $14, $15) RETURNING id`,
    [mailbox.id, sentAs.providerId ?? sentAs.messageId, sentAs.messageId, sentAs.threadId ?? '', mailbox.display_name ?? '', mailbox.email,
      addresses(to), addresses(cc), subject, sentAt.toISOString(), text, html, thread, addresses(bcc), attachments],
  );
  return { emailId: Number(kept!.id), threadId: thread };
}
