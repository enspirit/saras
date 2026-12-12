// State: the files a member attached to what they write, which wait to be sent with it (decision
// 0073). They are held by the email they are a reply to, or by the member who writes a new email
// in an organisation. They go when what they wait for left, or was discarded: the content of a
// file is kept for that long, and no longer.
import type { FileToSend } from '../../../../shared/file-to-send.ts';
import type { Sql } from '../../../tooling/db.ts';
import type { FilesHolder, FileToKeep } from '../../model/file-to-send.ts';

/** The condition that says whose files they are, its parameters numbered from `first`, and those parameters. */
const heldBy = (holder: FilesHolder, first = 1): { sql: string; params: number[] } =>
  'email' in holder
    ? { sql: `email_id = $${first}`, params: [holder.email] }
    : { sql: `email_id IS NULL AND org_id = $${first} AND user_id = $${first + 1}`, params: [holder.organization, holder.member] };

/** The files that wait, in the order they were attached: never their content. */
export function filesToSend(db: Sql, holder: FilesHolder): Promise<FileToSend[]> {
  const { sql, params } = heldBy(holder);
  return db.query<FileToSend>(`SELECT id, name, type, size FROM files_to_send WHERE ${sql} ORDER BY id`, params);
}

/** The files that wait, with their content: what is handed to the mailbox. */
export function filesToHand(db: Sql, holder: FilesHolder): Promise<FileToKeep[]> {
  const { sql, params } = heldBy(holder);
  return db.query<FileToKeep>(`SELECT name, type, size, content FROM files_to_send WHERE ${sql} ORDER BY id`, params);
}

/** Keeps a file, to wait. Returns it as who writes is told it. */
export async function keepFile(tx: Sql, holder: FilesHolder, { name, type, size, content }: FileToKeep): Promise<FileToSend> {
  const [email, organization, member] = 'email' in holder ? [holder.email, null, null] : [null, holder.organization, holder.member];
  const kept = await tx.one<{ id: number }>('INSERT INTO files_to_send (email_id, org_id, user_id, name, type, size, content) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id', [email, organization, member, name, type, size, content]);
  return { id: Number(kept!.id), name, type, size };
}

/** Takes one file away. Returns whether it was waiting there. */
export async function dropFile(tx: Sql, holder: FilesHolder, id: unknown): Promise<boolean> {
  const { sql, params } = heldBy(holder, 2);
  return (await tx.run(`DELETE FROM files_to_send WHERE id = $1 AND ${sql}`, [Number(id) || 0, ...params])) > 0;
}

/** Nothing waits any more: what the files went with left, or was discarded. */
export async function dropFiles(tx: Sql, holder: FilesHolder): Promise<void> {
  const { sql, params } = heldBy(holder);
  await tx.run(`DELETE FROM files_to_send WHERE ${sql}`, params);
}

/**
 * Forgets the files that waited, for longer than this many days, for a reply nobody sent: they go as the draft does. And those that
 * waited that long for a new email of which nothing is kept any more: its draft went before them, or was never kept.
 */
export async function dropFilesOlderThan(db: Sql, days: number): Promise<void> {
  await db.run(
    `DELETE FROM files_to_send f WHERE f.email_id IS NOT NULL AND f.added_at < now() - make_interval(days => $1)
       AND NOT EXISTS (SELECT 1 FROM replies r WHERE r.email_id = f.email_id AND r.mode = 'leaving')`,
    [days],
  );
  await db.run(
    `DELETE FROM files_to_send f WHERE f.email_id IS NULL AND f.added_at < now() - make_interval(days => $1)
       AND NOT EXISTS (SELECT 1 FROM replies n WHERE n.email_id IS NULL AND n.org_id = f.org_id AND n.user_id = f.user_id)`,
    [days],
  );
}
