// A file attached to an email, read again from the mailbox it is in: saras keeps its description only, and
// nothing of what it reads here. What ReadAttachedFile shows, and what a forward attaches (decision 0153).
import { errorMessage } from '../../tooling/errors.ts';
import { isPastRetention } from './computations/emails.ts';
import type { AttachedFile } from '../model/mailbox.ts';
import { Refusal } from '../refusal.ts';
import { emailFor } from './state/emails.ts';
import type { OwnedEmailRow } from './state/emails.ts';
import { mailboxFor } from '../mailboxes/state/mailboxes.ts';
import type { Actor, Untransacted } from '../world.ts';

type Reach = Pick<Untransacted, 'db' | 'mail' | 'config'>;

/** The place of a file in the list of an email's attachments, from 0; -1 for what is not one. */
const placeOf = (index: unknown): number => (/^\d{1,4}$/.test(String(index)) ? Number(index) : -1);

async function readFrom({ db, mail }: Reach, actor: Actor, email: OwnedEmailRow, place: number): Promise<AttachedFile | null> {
  const provider = mail.providerFor(await db.transaction((tx) => mailboxFor(tx, actor, email.account_id)));
  if (!provider.files) throw new Refusal('invalid', 'emails.attachmentsNotRead');
  try {
    const [file] = await provider.files({ providerId: email.provider_id, folder: email.folder }, [{ place }]);
    return file ?? null;
  } catch (e) {
    throw new Refusal('upstream', 'emails.attachmentFailed', { detail: errorMessage(e) });
  }
}

/** The file at a place of an email the member may see, read again from its mailbox; refused when it cannot be. Holds no transaction while it asks. */
export async function attachedFile(world: Reach, actor: Actor, emailId: unknown, index: unknown): Promise<AttachedFile> {
  const email = await world.db.transaction((tx) => emailFor(tx, actor, emailId));
  if (isPastRetention(email.date, world.config.retentionDays)) throw new Refusal('gone', 'emails.contentErased');
  const file = placeOf(index) >= 0 ? await readFrom(world, actor, email, placeOf(index)) : null;
  if (!file) throw new Refusal('notFound', 'emails.attachmentNotFound');
  return file;
}
