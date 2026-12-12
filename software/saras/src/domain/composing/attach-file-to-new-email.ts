// AttachFileToNewEmail — a member attaches a file to a new email they write: it waits in saras,
// whole and theirs alone, until the email left or was discarded (decision 0073). Nothing reaches
// the mailbox. It is held by the draft of the new email: with none yet, one is begun for it, with nothing
// written, where the member writes it: from the mailbox, in the step and with the values the interface says, those of the board
// it is written on; from the first mailbox the member may use, in the first step, when it says none.
import type { FileToSend } from '../../../shared/file-to-send.ts';
import { fileToKeep } from '../emails/computations/files.ts';
import { filesToSend, keepFile } from '../emails/state/files-to-send.ts';
import { beginBlank, beginDraft } from '../emails/state/new-emails.ts';
import type { FileGiven } from '../model/file-to-send.ts';
import { operation } from '../operation.ts';
import { accepted, Refusal } from '../refusal.ts';
import type { Actor } from '../world.ts';
import type { Sql } from '../../tooling/db.ts';
import { named, writtenBy } from './given.ts';

/** Where a new email begun by a file is written: the mailbox it leaves from, the step and the values its thread begins with. */
export interface BegunWhere {
  mailboxId?: unknown;
  step?: unknown;
  attributes?: unknown;
}

/** The draft begun to hold a file, with nothing written: where the interface says, or from the first mailbox the member may use. */
async function begun(db: Sql, actor: Actor, where: BegunWhere): Promise<number | undefined> {
  if (where.mailboxId === undefined || where.mailboxId === null) return beginBlank(db, actor);
  const nothing = { subject: '', html: '', to: [], cc: [], bcc: [] };
  return beginDraft(db, actor, await writtenBy(db, actor, { ...nothing, mailboxId: where.mailboxId, step: where.step, attributes: where.attributes }));
}

export const attachFileToNewEmail = operation({
  name: 'AttachFileToNewEmail',
  call: async ({ db }, actor: Actor, id: unknown, given: FileGiven, where: BegunWhere = {}): Promise<{ id: number; file: FileToSend }> => {
    const mine = await named(db, actor, id);
    if (mine?.mode === 'leaving') throw new Refusal('conflict', 'newEmail.leaving');
    const file = accepted(fileToKeep(given, await filesToSend(db, mine?.id)));
    const draft = mine?.id ?? (await begun(db, actor, where));
    if (!draft) throw new Refusal('notFound', 'mailboxes.notFound');
    return { id: draft, file: await keepFile(db, draft, file) };
  },
});
