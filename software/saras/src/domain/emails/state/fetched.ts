// State: what a fetch asks of the emails kept and adds to them, a batch at a time: no statement
// per email, whatever the number of emails (decision 0061).
import type { Sql } from '../../../tooling/db.ts';
import { mergingIn } from './merged.ts';
import { tellJoined } from './told.ts';
import { FIRST_STEP } from '../../../../shared/workflow.ts';
import { log } from '../../../tooling/log.ts';
import type { IncomingEmail, ThreadHeaders } from '../../model/email.ts';
import { htmlToKeep, textToKeep } from '../computations/emails.ts';
import { sentToOf } from '../computations/recipients.ts';
import { NOTHING_ANSWERED, answeredBy, heldIn, placedIn, soughtBy } from '../computations/threads.ts';
import type { Answered, Forward, Joining, Placed, Starting, ThreadsFound } from '../computations/threads.ts';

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

/** The threads kept that a batch looks for, in one statement: by the emails it answers, the thread each came with, and by its keys; and which thread took each, when one did. */
async function threadsSought(db: Sql, mailboxId: number, emails: ThreadHeaders[]): Promise<ThreadsFound> {
  const sought = emails.map(soughtBy);
  const rows = await db.query<{ by: string; what: string; thread: number; taker: number | null }>(
    `SELECT 'message' AS by, e.message_id AS what, COALESCE(e.merged_from, e.thread_ref) AS thread, CASE WHEN e.merged_from IS NOT NULL THEN e.thread_ref END AS taker FROM emails e WHERE e.account_id = $1 AND e.message_id = ANY($2::text[])
     UNION ALL SELECT 'key', t.key, t.id, t.merged_into FROM threads t WHERE t.account_id = $1 AND t.key = ANY($3::text[])`,
    [mailboxId, sought.map((s) => s.parent).filter(Boolean), sought.map((s) => s.key)],
  );
  const by = (kind: string): Map<string, number> => new Map(rows.filter((row) => row.by === kind).map((row) => [row.what, Number(row.thread)]));
  const taker = new Map(rows.flatMap((row) => (row.taker === null ? [] : [[Number(row.thread), Number(row.taker)] as const])));
  return { byMessage: by('message'), byKey: by('key'), taker };
}

/** The threads a batch started, by their keys; and the forwards the rules asked of those it started itself, by thread. */
interface Started {
  ids: Map<string, number>;
  forwards: (Forward & { thread: number })[];
}

/**
 * The threads these keys start, in one statement: each stands where the rule that speaks of it says, with that rule's name, or in
 * the first step of the workflow, with the values a rule gives it. A thread another fetch started meanwhile stands where it stood,
 * and is forwarded by that fetch alone.
 */
async function threadsStarted(db: Sql, mailboxId: number, starting: Starting[]): Promise<Started> {
  if (!starting.length) return { ids: new Map(), forwards: [] };
  const rows = await db.query<{ id: number; key: string; fresh: boolean }>(
    `INSERT INTO threads (account_id, key, status, status_rule, attributes_json, lines_json)
     SELECT $1, x.key, COALESCE(x.status, $6), x.rule, x.attributes, x.lines
     FROM unnest($2::text[], $3::text[], $4::text[], $5::text[], $7::text[]) AS x(key, status, rule, attributes, lines)
     ON CONFLICT (account_id, key) DO UPDATE SET key = EXCLUDED.key RETURNING id, key, (xmax = 0) AS fresh`,
    [mailboxId, starting.map((s) => s.key), starting.map((s) => s.status ?? null), starting.map((s) => s.rule ?? null), starting.map((s) => JSON.stringify(s.values ?? {})), FIRST_STEP, starting.map((s) => JSON.stringify(s.lines ?? {}))],
  );
  const fresh = new Map(rows.filter((row) => row.fresh).map((row) => [row.key, Number(row.id)]));
  const forwards = starting.flatMap(({ key, forward }) => (forward && fresh.has(key) ? [{ ...forward, thread: fresh.get(key)! }] : []));
  return { ids: new Map(rows.map((row) => [row.key, Number(row.id)])), forwards };
}

/** An email as a row to keep, in its thread. */
const rowOf = (email: IncomingEmail, thread: number): Record<string, unknown> => ({
  provider_id: email.providerId, message_id: email.messageId, thread_id: email.threadId, refs: email.refs || '', in_reply_to: email.inReplyTo || '',
  from_name: email.fromName, from_addr: email.fromAddr, reply_to: email.replyTo || '', to_json: JSON.stringify(email.to), cc_json: JSON.stringify(email.cc),
  subject: email.subject, date: email.date, body_text: textToKeep(email.bodyText), attachments_json: JSON.stringify(email.attachments),
  body_html: htmlToKeep(email.bodyHtml ?? ''), headers_json: JSON.stringify(email.headers ?? {}), thread_ref: thread, bcc_json: JSON.stringify(email.bcc ?? []),
  read: email.read === true,
});

const COLUMNS = 'provider_id, message_id, thread_id, refs, in_reply_to, from_name, from_addr, reply_to, to_json, cc_json, subject, date, body_text, attachments_json, body_html, headers_json, thread_ref, bcc_json, read';
const TYPES: Record<string, string> = { date: 'timestamptz', thread_ref: 'integer', read: 'boolean' };
const TYPED = COLUMNS.split(', ').map((column) => `${column} ${TYPES[column] ?? 'text'}`).join(', ');

/**
 * Keeps rows, in one statement. One already kept (same mailbox, folder and identifier) is left as it is, and so is a sent one saras
 * kept when it sent it (same mailbox and Message-ID). Where a thread stands is not touched. What the mailbox sent is read.
 */
const keepRows = async (db: Sql, mailboxId: number, folder: string, rows: Record<string, unknown>[], sent: boolean): Promise<void> =>
  void (await db.run(
    `INSERT INTO emails (account_id, folder, sent, ${COLUMNS})
     SELECT $1, $2, $3, ${COLUMNS.split(', ').map((column) => (column === 'read' ? '$3 OR x.read' : `x.${column}`)).join(', ')} FROM jsonb_to_recordset($4::jsonb) AS x(${TYPED})
     WHERE NOT ($3 AND x.message_id IS NOT NULL AND x.message_id <> '' AND EXISTS (SELECT 1 FROM emails k WHERE k.account_id = $1 AND k.message_id = x.message_id AND k.sent))
     ON CONFLICT (account_id, folder, provider_id) DO NOTHING`,
    [mailboxId, folder, sent, JSON.stringify(rows)],
  ));

/** Keeps the rows of a batch, where there are some, and says how many, in which threads, by number: what a reviewer follows an email by, and never a subject or a correspondent. */
async function keepAll(db: Sql, mailboxId: number, folder: string, rows: Record<string, unknown>[], sent: boolean): Promise<void> {
  if (!rows.length) return;
  await keepRows(db, mailboxId, folder, rows, sent);
  log.debug('emails.kept', { kept: rows.length, sent, threads: [...new Set(rows.map((row) => row.thread_ref as number))].slice(0, 50) });
}

/** What the threads a batch starts are given, which the rules of the organisation say (rules/state/rules.ts, `startingOf`): the fetch asks it, and this module knows no rule. */
export type StartingOf = (db: Sql, mailboxId: number, emails: IncomingEmail[], placed: Placed[]) => Promise<Starting[]>;

/** What brings back to sort the threads emails joined (rules/state/rules.ts, `repliedTo`, decision 0126): the fetch asks it once they are kept. */
export type RepliedTo = (db: Sql, mailboxId: number, replies: Joining[]) => Promise<unknown>;

/** What begins the forwards the rules asked of the threads a batch started (composing/forwarding.ts, decision 0154), once their emails are kept. */
export type ForwardsBegun = (db: Sql, mailboxId: number, forwards: (Forward & { thread: number })[]) => Promise<unknown>;

/** The rules a fetch asks: of the threads a batch starts, and of those its emails join; and what forwards what they ask. */
export interface RulesAtFetch {
  starting: StartingOf;
  replied: RepliedTo;
  forwarded?: ForwardsBegun;
}

/** Without rules, every thread a batch starts is to sort, an email that joins one moves none, and nothing is forwarded. */
const NO_RULES: RulesAtFetch = {
  starting: async (_db, _mailbox, _emails, placed) => [...new Set(placed.flatMap(({ key }) => key ?? []))].map((key) => ({ key })),
  replied: async () => undefined,
};

const NONE_STARTED: Started = { ids: new Map(), forwards: [] };

/** Of the Message-IDs of a batch, those of what the mailbox sent and saras keeps: copies of what saras sent, or of what it read sent, which are no new email. */
async function copiesOfOurs(db: Sql, mailboxId: number, messageIds: string[]): Promise<Set<string>> {
  const rows = await db.query<{ message_id: string }>('SELECT message_id FROM emails WHERE account_id = $1 AND sent AND message_id = ANY($2::text[])', [mailboxId, messageIds.filter(Boolean)]);
  return new Set(rows.map((row) => row.message_id));
}

/** The emails of a batch that joined a thread kept before it, but what saras keeps as sent: those someone wrote in the thread again, oldest first (decision 0126). */
async function repliesOf(db: Sql, mailboxId: number, emails: IncomingEmail[], placed: Placed[]): Promise<Joining[]> {
  const joined = emails.flatMap((email, i) => (placed[i]!.id === undefined ? [] : [{ email, thread: placed[i]!.id! }]));
  if (!joined.length) return [];
  const ours = await copiesOfOurs(db, mailboxId, joined.map(({ email }) => email.messageId ?? ''));
  return joined.filter(({ email }) => !ours.has(email.messageId ?? '')).map(({ email, thread }) => ({ thread, fromAddr: email.fromAddr, subject: email.subject, recipients: sentToOf(email), headers: email.headers }));
}

/** The oldest first: an answer of a batch then finds what it answers in it. */
const oldestFirst = (emails: IncomingEmail[]): IncomingEmail[] => [...emails].sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

/** A batch, once no thread of its mailbox is being merged, nor is until it is kept (decision 0157): each would hold threads the other waits for. */
const aloneIn = async (db: Sql, mailboxId: number, emails: IncomingEmail[]): Promise<IncomingEmail[]> => (await mergingIn(db, mailboxId), emails);

/**
 * Keeps a batch of emails a mailbox handed over, each in its thread: the one it joins, else one it starts, to sort. A sent one starts
 * none, and is not kept when it joins none. A thread that starts is given what the rules of the organisation say of the email that
 * starts it (decision 0071). Says what those that started a thread answer, which saras does not hold. Six statements, whatever the
 * number of emails, and three more where emails join threads kept, to bring them back to sort (decision 0126).
 */
export async function keepArrived(db: Sql, mailboxId: number, folder: string, arrived: IncomingEmail[], sent = false, rules = NO_RULES): Promise<Answered> {
  if (!arrived.length) return NOTHING_ANSWERED;
  const emails = await aloneIn(db, mailboxId, oldestFirst(arrived));
  const found = await threadsSought(db, mailboxId, emails);
  const placed: Placed[] = placedIn(emails, found);
  // The rules are asked where a thread starts, and not for a batch that starts none.
  const starts = !sent && placed.some((p) => p.key !== undefined);
  const started = starts ? await threadsStarted(db, mailboxId, await rules.starting(db, mailboxId, emails, placed)) : NONE_STARTED;
  const threadOf = (p: Placed): number | undefined => p.id ?? started.ids.get(p.key);
  const rows = emails.flatMap((email, i) => (threadOf(placed[i]!) === undefined ? [] : [rowOf(email, threadOf(placed[i]!)!)]));
  // Read before they are kept: of a batch of what was sent, what saras sent is kept already, and what another mail client sent is not yet.
  const joining = heldIn(found, placed);
  const joined = await repliesOf(db, mailboxId, emails, joining);
  await keepAll(db, mailboxId, folder, rows, sent);
  if (started.forwards.length) await rules.forwarded?.(db, mailboxId, started.forwards);
  await rules.replied(db, mailboxId, joined);
  // An email that joins a thread is told what its thread is, in its mailbox (decision 0100), once it came back to sort if it does.
  if (!sent) await tellJoined(db, [...new Set(joining.flatMap((p) => p.id ?? []))]);
  return sent ? NOTHING_ANSWERED : answeredBy(emails, placed);
}
