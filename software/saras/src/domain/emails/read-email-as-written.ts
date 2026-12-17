// ReadEmailAsWritten — observation: the HTML of an email, rebuilt as a document to show in a
// frame. Not found for an email that has none. The images it shows of the files of its message
// (`cid:`) are read again from the mailbox and put in the document as data: a frame that is no
// origin of ours could not ask saras for them. Nothing of them is kept.
import { log } from '../../tooling/log.ts';
import { asData, fileImagesOf, receivedDocument } from '../../tooling/received-html.ts';
import type { CarriedImages } from '../../tooling/received-html.ts';
import { isPastRetention } from './computations/emails.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import { emailFor } from './state/emails.ts';
import type { OwnedEmailRow } from './state/emails.ts';
import { mailboxFor } from '../mailboxes/state/mailboxes.ts';
import type { Actor, Untransacted } from '../world.ts';

/** How many images of files a document carries at most: past them, an email shows their alternative text. */
const IMAGES = 20;

/** The images of files the HTML shows, read from the mailbox in one reading; none when it cannot hand them over or does not answer. */
async function imagesOf({ db, mail }: Pick<Untransacted, 'db' | 'mail'>, actor: Actor, email: OwnedEmailRow, ids: string[]): Promise<CarriedImages> {
  const provider = mail.providerFor(await db.transaction((tx) => mailboxFor(tx, actor, email.account_id)));
  if (!provider.files) return new Map();
  try {
    const read = await provider.files({ providerId: email.provider_id, folder: email.folder }, ids.map((contentId) => ({ contentId })));
    const carried: CarriedImages = new Map();
    read.forEach((file, i) => {
      const data = file && asData(file.type, file.content);
      if (data) carried.set(ids[i]!, data);
    });
    return carried;
  } catch {
    log.info('email.imagesUnread', { email: email.id, mailbox: email.account_id });
    return new Map();
  }
}

export const readEmailAsWritten = operation({
  name: 'ReadEmailAsWritten',
  transactionPolicy: 'within_call',
  call: async (world, actor: Actor, id: unknown): Promise<string> => {
    const row = await world.db.transaction((tx) => emailFor(tx, actor, id));
    if (!row.body_html) throw new Refusal('notFound', 'emails.notFound');
    const ids = isPastRetention(row.date, world.config.retentionDays) ? [] : fileImagesOf(row.body_html).slice(0, IMAGES);
    return receivedDocument(row.body_html, ids.length ? await imagesOf(world, actor, row, ids) : new Map());
  },
});
