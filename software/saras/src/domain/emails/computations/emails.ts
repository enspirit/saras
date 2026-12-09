// Pure: an email, from how it is kept to how operations see it.
import type { Email, EmailRow } from '../../model/email.ts';

/** Who wrote, to whom, and whom to answer. */
const correspondentsOf = (row: EmailRow) => ({
  fromName: row.from_name,
  fromAddr: row.from_addr,
  replyTo: row.reply_to,
  to: JSON.parse(row.to_json),
  cc: JSON.parse(row.cc_json),
  bcc: JSON.parse(row.bcc_json),
});

export const rowToEmail = (row: EmailRow): Email => ({
  id: row.id,
  accountId: row.account_id,
  folder: row.folder,
  providerId: row.provider_id,
  messageId: row.message_id,
  threadId: row.thread_id,
  refs: row.refs,
  ...correspondentsOf(row),
  subject: row.subject,
  date: row.date.toISOString(),
  bodyText: row.body_text,
  bodyHtml: row.body_html,
  attachments: JSON.parse(row.attachments_json),
  status: row.status,
  thread: row.thread_ref,
  sent: row.sent,
});

const MAX_STORED_BODY = 100_000;

/** The text kept of an email. PostgreSQL text cannot hold a NUL character, which a malformed mail may contain. */
export const textToKeep = (body: string): string => body.replaceAll('\u0000', '').slice(0, MAX_STORED_BODY);

const MAX_STORED_HTML = 500_000;

/** The HTML kept of an email. One too long is not kept at all: the half of a layout is worse than the text, which is kept beside it. */
export function htmlToKeep(html: string): string {
  const clean = html.replaceAll('\u0000', '');
  return clean.length > MAX_STORED_HTML ? '' : clean;
}

/** Whether an email is older than what the server keeps content for: its text is erased, and its files are no longer read from the mailbox either. */
export const isPastRetention = (date: Date, retentionDays: number, now: Date = new Date()): boolean =>
  retentionDays > 0 && date.getTime() < now.getTime() - retentionDays * 86_400_000;
