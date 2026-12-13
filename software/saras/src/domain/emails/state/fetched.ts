// State: what a fetch asks of the emails kept and adds to them, a batch at a time: no statement
// per email, whatever the number of emails (decision 0061).
import type { Sql } from '../../../tooling/db.ts';
import { log } from '../../../tooling/log.ts';
import type { IncomingEmail, ThreadHeaders } from '../../model/email.ts';
import { htmlToKeep, textToKeep } from '../computations/emails.ts';
import { NOTHING_ANSWERED, answeredBy, placedIn, soughtBy } from '../computations/threads.ts';
import type { Answered, Placed, ThreadsFound } from '../computations/threads.ts';
import { startingBy } from '../../rules/computations/started.ts';
import type { Starting } from '../../rules/computations/started.ts';
import { linesHoldingFor } from '../../rules/state/senders.ts';
import { byDomain } from '../../rules/computations/senders.ts';
import type { LinesByDomain } from '../../rules/computations/senders.ts';
import { domainOf } from '../../../../shared/rule.ts';

/**
 * Of the messages a mailbox listed in a folder, those saras keeps already, by the mailbox's own identifiers: of what it sent, in whatever
 * folder. Two questions in one statement: the first, asked at every fetch, is answered by the index of an email's identity.
 */
export async function keptAmong(db: Sql, mailboxId: number, folder: string, ids: string[], sent: boolean): Promise<Set<string>> {
  const kept = await db.query<{ provider_id: string }>(
    `SELECT provider_id FROM emails WHERE account_id = $1 AND folder = $2 AND provider_id = ANY($3::text[])
     UNION ALL SELECT provider_id FROM emails WHERE $4 AND account_id = $1 AND sent AND folder <> $2 AND provider_id = ANY($3::text[])`,
    [mailboxId, folder, ids, sent],
  );
  return new Set(kept.map((row) => row.provider_id));
}

/**
 * Of the messages a mailbox sent, by what says their thread, those saras wants: one that joins a thread that is kept, by its key or
 * by the email it answers, and is not kept itself. A sent message starts no thread ([decision 0042]).
 */
export async function wantedAmong(db: Sql, mailboxId: number, sent: ThreadHeaders[]): Promise<Set<string>> {
  const sought = sent.map(soughtBy);
  const wanted = await db.query<{ id: string }>(
    `SELECT x.id FROM unnest($2::text[], $3::text[], $4::text[], $5::text[]) AS x(id, message, key, parent)
     WHERE NOT EXISTS (SELECT 1 FROM emails e WHERE e.account_id = $1 AND x.message <> '' AND e.message_id = x.message)
       AND (EXISTS (SELECT 1 FROM threads t WHERE t.account_id = $1 AND t.key = x.key)
         OR EXISTS (SELECT 1 FROM emails e WHERE e.account_id = $1 AND x.parent <> '' AND e.message_id = x.parent))`,
    [mailboxId, sent.map((m) => m.providerId), sent.map((m) => m.messageId ?? ''), sought.map((s) => s.key), sought.map((s) => s.parent)],
  );
  return new Set(wanted.map((row) => row.id));
}

/** The threads kept that a batch looks for, in one statement: by the emails it answers, and by its keys. */
async function threadsSought(db: Sql, mailboxId: number, emails: ThreadHeaders[]): Promise<ThreadsFound> {
  const sought = emails.map(soughtBy);
  const rows = await db.query<{ by: string; what: string; thread: number }>(
    `SELECT 'message' AS by, e.message_id AS what, e.thread_ref AS thread FROM emails e WHERE e.account_id = $1 AND e.message_id = ANY($2::text[])
     UNION ALL SELECT 'key', t.key, t.id FROM threads t WHERE t.account_id = $1 AND t.key = ANY($3::text[])`,
    [mailboxId, sought.map((s) => s.parent).filter(Boolean), sought.map((s) => s.key)],
  );
  const by = (kind: string): Map<string, number> => new Map(rows.filter((row) => row.by === kind).map((row) => [row.what, Number(row.thread)]));
  return { byMessage: by('message'), byKey: by('key') };
}

/**
 * The threads these keys start, in one statement: each stands where the rule that speaks of it says, with that rule's name, or in
 * the first step (the default of the table). A thread another fetch started meanwhile stands where it stood.
 */
async function threadsStarted(db: Sql, mailboxId: number, starting: Starting[]): Promise<Map<string, number>> {
  if (!starting.length) return new Map();
  const rows = await db.query<{ id: number; key: string }>(
    `INSERT INTO threads (account_id, key, status, status_rule) SELECT $1, x.key, COALESCE(x.status, 'sort'), x.rule FROM unnest($2::text[], $3::text[], $4::text[]) AS x(key, status, rule)
     ON CONFLICT (account_id, key) DO UPDATE SET key = EXCLUDED.key RETURNING id, key`,
    [mailboxId, starting.map((s) => s.key), starting.map((s) => s.status ?? null), starting.map((s) => s.rule ?? null)],
  );
  return new Map(rows.map((row) => [row.key, Number(row.id)]));
}

/** An email as a row to keep, in its thread. */
const rowOf = (email: IncomingEmail, thread: number): Record<string, unknown> => ({
  provider_id: email.providerId, message_id: email.messageId, thread_id: email.threadId, refs: email.refs || '', in_reply_to: email.inReplyTo || '',
  from_name: email.fromName, from_addr: email.fromAddr, reply_to: email.replyTo || '', to_json: JSON.stringify(email.to), cc_json: JSON.stringify(email.cc),
  subject: email.subject, date: email.date, body_text: textToKeep(email.bodyText), attachments_json: JSON.stringify(email.attachments),
  body_html: htmlToKeep(email.bodyHtml ?? ''), headers_json: JSON.stringify(email.headers ?? {}), thread_ref: thread, bcc_json: JSON.stringify(email.bcc ?? []),
});

const COLUMNS = 'provider_id, message_id, thread_id, refs, in_reply_to, from_name, from_addr, reply_to, to_json, cc_json, subject, date, body_text, attachments_json, body_html, headers_json, thread_ref, bcc_json';
const TYPED = COLUMNS.split(', ').map((column) => `${column} ${column === 'date' ? 'timestamptz' : column === 'thread_ref' ? 'integer' : 'text'}`).join(', ');

/**
 * Keeps rows, in one statement. One already kept (same mailbox, folder and identifier) is left as it is, and so is a sent one saras
 * kept when it sent it (same mailbox and Message-ID). Where a thread stands is not touched.
 */
const keepRows = async (db: Sql, mailboxId: number, folder: string, rows: Record<string, unknown>[], sent: boolean): Promise<void> =>
  void (await db.run(
    `INSERT INTO emails (account_id, folder, sent, ${COLUMNS})
     SELECT $1, $2, $3, ${COLUMNS.split(', ').map((column) => `x.${column}`).join(', ')} FROM jsonb_to_recordset($4::jsonb) AS x(${TYPED})
     WHERE NOT ($3 AND x.message_id IS NOT NULL AND x.message_id <> '' AND EXISTS (SELECT 1 FROM emails k WHERE k.account_id = $1 AND k.message_id = x.message_id AND k.sent))
     ON CONFLICT (account_id, folder, provider_id) DO NOTHING`,
    [mailboxId, folder, sent, JSON.stringify(rows)],
  ));

/** The lines of the senders that hold for a mailbox, of the domains a batch was written from, by domain: one statement, by the index of the lines. */
const linesOf = async (db: Sql, mailboxId: number, emails: IncomingEmail[]): Promise<LinesByDomain> =>
  byDomain(await linesHoldingFor(db, mailboxId, [...new Set(emails.flatMap((email) => domainOf(email.fromAddr) ?? []))]));

/** The oldest first: an answer of a batch then finds what it answers in it. */
const oldestFirst = (emails: IncomingEmail[]): IncomingEmail[] => [...emails].sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

/**
 * Keeps a batch of emails a mailbox handed over, each in its thread: the one it joins, else one it starts, to sort. A sent one starts
 * none, and is not kept when it joins none. A thread that starts is given what the rules of the organisation say of the email that
 * starts it (decision 0071). Says what those that started a thread answer, which saras does not hold. Five statements, whatever the
 * number of emails.
 */
export async function keepArrived(db: Sql, mailboxId: number, folder: string, arrived: IncomingEmail[], sent = false): Promise<Answered> {
  if (!arrived.length) return NOTHING_ANSWERED;
  const emails = oldestFirst(arrived);
  const placed: Placed[] = placedIn(emails, await threadsSought(db, mailboxId, emails));
  // The lines of the senders are read where a thread starts, and not for a batch that starts none.
  const starts = !sent && placed.some((p) => p.key !== undefined);
  const started = starts ? await threadsStarted(db, mailboxId, startingBy(emails, placed, mailboxId, await linesOf(db, mailboxId, emails))) : new Map<string, number>();
  const threadOf = (p: Placed): number | undefined => p.id ?? started.get(p.key);
  const rows = emails.flatMap((email, i) => (threadOf(placed[i]!) === undefined ? [] : [rowOf(email, threadOf(placed[i]!)!)]));
  if (rows.length) {
    await keepRows(db, mailboxId, folder, rows, sent);
    // The threads the emails joined, by number: what a reviewer follows an email by, and never a subject or a correspondent.
    log.debug('emails.kept', { kept: rows.length, sent, threads: [...new Set(rows.map((row) => row.thread_ref as number))].slice(0, 50) });
  }
  return sent ? NOTHING_ANSWERED : answeredBy(emails, placed);
}
