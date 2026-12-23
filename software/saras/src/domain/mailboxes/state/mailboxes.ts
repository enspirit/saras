// State: the mailboxes of an organisation.
import type { Mailbox } from '../../../../shared/mailbox.ts';
import type { Sql } from '../../../tooling/db.ts';
import { encodeProblem } from '../../../tooling/messages.ts';
import type { ServerProblem } from '../../../tooling/messages.ts';
import type { AccountKind, AccountRow } from '../../model/mailbox.ts';
import { Refusal } from '../../refusal.ts';
import type { Actor } from '../../world.ts';

/**
 * Derived notion "may use a mailbox": it is in the member's organisation, and is theirs or
 * shared. As a SQL condition on the accounts table aliased `a`; `org` and `user` are the
 * positions of the two parameters.
 */
export const mayUse = (org: string, user: string): string => `a.org_id = ${org} AND (a.user_id = ${user} OR a.shared)`;

export const mailboxById = async (db: Sql, id: number): Promise<AccountRow> => (await db.one<AccountRow>('SELECT * FROM accounts WHERE id = $1', [id]))!;

/** The mailbox with this number, of whatever organisation, for the software. Refused as not found when there is none. */
export async function mailboxKept(db: Sql, id: unknown): Promise<AccountRow> {
  const mailbox = await db.one<AccountRow>('SELECT * FROM accounts WHERE id = $1', [Number(id) || 0]);
  if (!mailbox) throw new Refusal('notFound', 'mailboxes.notFound');
  return mailbox;
}

/** The mailbox with this number, if the member may use it. Refused as not found otherwise: what one may not see does not exist. */
export async function mailboxFor(db: Sql, { member, organization }: Actor, id: unknown): Promise<AccountRow> {
  const mailbox = await db.one<AccountRow>(`SELECT a.* FROM accounts a WHERE a.id = $1 AND ${mayUse('$2', '$3')}`, [Number(id) || 0, organization.id, member.id]);
  if (!mailbox) throw new Refusal('notFound', 'mailboxes.notFound');
  return mailbox;
}

/** Whether this member may still use the mailbox: theirs or shared, in an organisation they are a member of. Nobody may, once they are a member no more. */
export const stillUsable = async (db: Sql, mailboxId: number, memberId: number | null): Promise<boolean> =>
  Boolean(await db.one(`SELECT 1 AS yes FROM accounts a JOIN memberships m ON m.org_id = a.org_id AND m.user_id = $2 WHERE a.id = $1 AND (a.user_id = $2 OR a.shared)`, [mailboxId, memberId]));

/** The mailbox connected at this address, if any, in whatever organisation and of whatever kind: an address is connected once on the installation. */
export const mailboxAt = (db: Sql, address: string): Promise<AccountRow | undefined> => db.one<AccountRow>('SELECT * FROM accounts WHERE email = $1', [address]);

export interface NewMailbox {
  organizationId: number;
  ownerId: number;
  shared: boolean;
  kind: AccountKind;
  address: string;
  displayName: string;
  sealedCredentials: string;
  /** Whether the access held lets saras change the mailbox. */
  mayChange: boolean;
}

export const addMailbox = async (db: Sql, m: NewMailbox): Promise<AccountRow> =>
  (await db.one<AccountRow>('INSERT INTO accounts (org_id, user_id, shared, kind, email, display_name, config_enc, may_change) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *', [
    m.organizationId,
    m.ownerId,
    m.shared,
    m.kind,
    m.address,
    m.displayName,
    m.sealedCredentials,
    m.mayChange,
  ]))!;

/** What was known of the folders of a mailbox is forgotten: they are read whole next (decision 0061). Said before the statement that leaves it to be fetched. */
const FORGETTING_MARKS = (mailbox: string): string => `WITH forgotten AS (DELETE FROM folder_marks WHERE account_id = ${mailbox}) `;

/** New credentials for a mailbox; what went wrong with the old ones is forgotten, and it is to be fetched anew: it has no last fetch, and no mark. */
export const renewCredentials = async (db: Sql, mailboxId: number, sealedCredentials: string, displayName: string, mayChange: boolean): Promise<AccountRow> =>
  (await db.one<AccountRow>(FORGETTING_MARKS('$3') + 'UPDATE accounts SET config_enc = $1, display_name = $2, last_error = NULL, last_sync_at = NULL, fetch_after = NULL, may_change = $4 WHERE id = $3 RETURNING *', [sealedCredentials, displayName, mailboxId, mayChange]))!;

export const nameMailbox = async (db: Sql, mailboxId: number, displayName: string): Promise<void> =>
  void (await db.run('UPDATE accounts SET display_name = $1 WHERE id = $2', [displayName, mailboxId]));

/** A mailbox becomes shared: every member of its organisation may use it from then on. */
export const shareMailbox = async (db: Sql, mailboxId: number): Promise<void> => void (await db.run('UPDATE accounts SET shared = true WHERE id = $1', [mailboxId]));

/** A mailbox watches this folder; what went wrong before is forgotten, and it is to be fetched anew: it has no last fetch, and no mark. */
export const watchFolder = async (db: Sql, mailboxId: number, folder: { id: string; name: string }, fetched: { days: number | null; unreadOnly: boolean }): Promise<AccountRow> =>
  (await db.one<AccountRow>(FORGETTING_MARKS('$5') + 'UPDATE accounts SET folder = $1, folder_name = $2, fetch_days = $3, unread_only = $4, last_error = NULL, last_sync_at = NULL, fetch_after = NULL WHERE id = $5 RETURNING *', [folder.id, folder.name, fetched.days, fetched.unreadOnly, mailboxId]))!;

/** Forgets a mailbox, and with it everything saras kept from it. */
export const forgetMailbox = async (db: Sql, mailboxId: number): Promise<void> => void (await db.run('DELETE FROM accounts WHERE id = $1', [mailboxId]));

/**
 * The same, of a mailbox whose credentials are still those that were read: whether it was there
 * to forget. One whose access was renewed since, or that somebody took, is left as it is.
 */
export const forgetMailboxHolding = async (db: Sql, { id, config_enc }: Pick<AccountRow, 'id' | 'config_enc'>): Promise<boolean> =>
  (await db.run('DELETE FROM accounts WHERE id = $1 AND config_enc = $2', [id, config_enc])) > 0;

/** The mailboxes that watch a folder, and whose host may be asked now. */
export const mailboxesToFetch = (db: Sql): Promise<AccountRow[]> =>
  db.query<AccountRow>('SELECT * FROM accounts WHERE folder IS NOT NULL AND (fetch_after IS NULL OR fetch_after <= now()) ORDER BY id');

/** The mailboxes of which something is left to come, and whose host may be asked now: the time kept with each has passed. */
export const mailboxesLeft = (db: Sql): Promise<AccountRow[]> =>
  db.query<AccountRow>('SELECT * FROM accounts WHERE folder IS NOT NULL AND fetch_after IS NOT NULL AND fetch_after <= now() ORDER BY id');

/** When a mailbox was last fetched, what went wrong if anything did, and until when its host is not to be asked: null when it may be at once. */
export const recordFetch = async (db: Sql, mailboxId: number, error: ServerProblem | null, after: Date | null): Promise<void> =>
  void (await db.run(`UPDATE accounts SET last_sync_at = now(), last_error = $1, fetch_after = $3 WHERE id = $2`, [encodeProblem(error), mailboxId, after]));

/** A mailbox as it is listed: with its owner, its last error encoded, its last fetch as a date, and how many of its emails are to handle. */
export type MailboxListed = Omit<Mailbox, 'canManage' | 'lastError' | 'lastSyncAt'> & { user_id: number; lastError: string | null; lastSyncAt: Date | null };

/** Whether saras may change a mailbox, as SQL of its row (decision 0098): as it was said, or, where not, by its kind. */
export const MAY_CHANGE = (a: string): string => `COALESCE(${a}.may_change, ${a}.kind <> 'google')`;

/** The folder an IMAP mailbox archives in, as its manager named it; none, once taken away (decision 0098). */
export const keepArchiveFolder = async (db: Sql, mailboxId: number, folder: string | null): Promise<void> =>
  void (await db.run('UPDATE accounts SET archive_folder = $2 WHERE id = $1', [mailboxId, folder]));

/** The mailboxes a member may use, shared ones first. Each says how far back it is fetched: what the server is set up for, when nothing was chosen. */
export const mailboxesListed = (db: Sql, { member, organization }: Actor, { syncDays, retentionDays }: { syncDays: number; retentionDays: number }): Promise<MailboxListed[]> =>
  db.query<MailboxListed>(
    `SELECT a.id, a.kind, a.email, a.display_name AS "displayName", a.shared, a.user_id, a.folder, a.folder_name AS "folderName", LEAST(COALESCE(a.fetch_days, $3), $4)::int AS "fetchDays", a.unread_only AS "unreadOnly",
            a.last_sync_at AS "lastSyncAt", a.last_error AS "lastError", a.archive_folder AS "archiveFolder", ${MAY_CHANGE('a')} AS "mayChange"
     FROM accounts a WHERE ${mayUse('$1', '$2')} ORDER BY a.shared DESC, a.id`,
    [organization.id, member.id, syncDays, retentionDays],
  );

/** Keeps the tokens a host renewed, sealed, with the mailbox. */
export const keepRenewedTokens = async (db: Sql, mailboxId: number, sealedTokens: string): Promise<void> =>
  void (await db.run('UPDATE accounts SET config_enc = $1 WHERE id = $2', [sealedTokens, mailboxId]));

/** The numbers of the mailboxes a member may use, in the order they are listed: shared ones first. */
export const mailboxesUsable = async (db: Sql, { member, organization }: Actor): Promise<number[]> =>
  (await db.query<{ id: number }>(`SELECT a.id FROM accounts a WHERE ${mayUse('$1', '$2')} ORDER BY a.shared DESC, a.id`, [organization.id, member.id])).map(({ id }) => id);
