// State: the files a member attached to what they write, which wait to be sent with it (decision
// 0073). They are held by what they wait for: the row of `replies` that is the draft of a reply, or
// of a new email. They go with that row, whatever takes it; and when it left, they are dropped: the
// content of a file is kept for that long, and no longer.
import type { FileToSend } from '../../../../shared/file-to-send.ts';
import type { Sql } from '../../../tooling/db.ts';
import type { FileToKeep } from '../../model/file-to-send.ts';

/** What the files wait for, by its number among `replies`: none when nothing is kept yet of what is written, and then no file waits. */
type Held = number | undefined;

/** The files that wait, in the order they were attached: never their content. */
export const filesToSend = (db: Sql, held: Held): Promise<FileToSend[]> =>
  db.query<FileToSend>('SELECT id, name, type, size FROM files_to_send WHERE reply_id = $1 ORDER BY id', [held ?? 0]);

/** The files that wait, with their content: what is handed to the mailbox. */
export const filesToHand = (db: Sql, held: number): Promise<FileToKeep[]> =>
  db.query<FileToKeep>('SELECT name, type, size, content FROM files_to_send WHERE reply_id = $1 ORDER BY id', [held]);

/** Keeps a file, to wait. Returns it as who writes is told it. */
export async function keepFile(tx: Sql, held: number, { name, type, size, content }: FileToKeep): Promise<FileToSend> {
  const kept = await tx.one<{ id: number }>('INSERT INTO files_to_send (reply_id, name, type, size, content) VALUES ($1, $2, $3, $4, $5) RETURNING id', [held, name, type, size, content]);
  return { id: Number(kept!.id), name, type, size };
}

/** Takes one file away. Returns whether it was waiting there. */
export const dropFile = async (tx: Sql, held: Held, id: unknown): Promise<boolean> =>
  (await tx.run('DELETE FROM files_to_send WHERE id = $1 AND reply_id = $2', [Number(id) || 0, held ?? 0])) > 0;

/** Nothing waits any more: what the files went with left, and stays as what was sent. */
export const dropFiles = async (tx: Sql, held: number): Promise<void> => void (await tx.run('DELETE FROM files_to_send WHERE reply_id = $1', [held]));
