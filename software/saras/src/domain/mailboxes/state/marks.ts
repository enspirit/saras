// State: what saras knows of the folders it reads of a mailbox (decision 0061).
import type { Sql } from '../../../tooling/db.ts';
import type { AccountRow } from '../../model/mailbox.ts';
import type { FolderKnown } from '../computations/reading.ts';

/** What is known of the folders of a mailbox, by folder. */
export async function marksOf(db: Sql, mailboxId: number): Promise<Map<string, FolderKnown>> {
  const rows = await db.query<{ folder: string; mark: string; behind: string | null; whole_at: Date }>('SELECT folder, mark, behind, whole_at FROM folder_marks WHERE account_id = $1', [mailboxId]);
  return new Map(rows.map((row) => [row.folder, { mark: row.mark, behind: row.behind, wholeAt: new Date(row.whole_at) }]));
}

/** The mailbox as a fetch read it when it began: what it watched, and when it was last fetched. */
export type AsRead = Pick<AccountRow, 'id' | 'folder' | 'fetch_days' | 'unread_only' | 'last_sync_at'>;

/**
 * What is known of a folder from now on. Of a mailbox that watches what it watched when the reading began, and was not left to be
 * fetched since (it says whether it is): a reading that started before a member chose otherwise says nothing of what is to be read now. When it was last
 * fetched is compared to the millisecond, which is all the server was told of it.
 */
export const keepKnown = async (db: Sql, read: AsRead, folder: string, { mark, behind, wholeAt }: FolderKnown): Promise<boolean> =>
  (await db.run(
    `INSERT INTO folder_marks (account_id, folder, mark, behind, whole_at)
     SELECT a.id, $2, $3, $4, $5 FROM accounts a
     WHERE a.id = $1 AND a.folder IS NOT DISTINCT FROM $6 AND a.fetch_days IS NOT DISTINCT FROM $7 AND a.unread_only = $8 AND date_trunc('milliseconds', a.last_sync_at) IS NOT DISTINCT FROM $9::timestamptz
     ON CONFLICT (account_id, folder) DO UPDATE SET mark = EXCLUDED.mark, behind = EXCLUDED.behind, whole_at = EXCLUDED.whole_at`,
    [read.id, folder, mark, behind, wholeAt, read.folder, read.fetch_days, read.unread_only, read.last_sync_at],
  )) > 0;
