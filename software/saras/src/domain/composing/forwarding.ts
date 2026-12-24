// Forwards a rule asks (decision 0154): the email that starts a conversation, forwarded as Forward writes one (decision 0092), in the
// language of the member who wrote the rule, its date in UTC, to the address the rule says. Each leaves at once, as that member, from
// the mailbox the email arrived in; its thread begins solved, as nothing is awaited of it. Its files are the email's, read from the
// mailbox as it is handed over (hand-over.ts). Asked by a fetch, in its transaction, once the emails of the batch are kept.
import { forwardedHtml, forwardSubject } from '../../../shared/forwarded.ts';
import type { ForwardWords } from '../../../shared/forwarded.ts';
import type { Address } from '../../../shared/email.ts';
import type { Sql } from '../../tooling/db.ts';
import { interfaceWords, spoken } from '../../tooling/interface-words.ts';
import type { Forward } from '../emails/computations/threads.ts';
import { beginForward, forwardedEmail, toForward } from '../emails/state/forwards.ts';
import type { Forwarding, ToForward } from '../emails/state/forwards.ts';
import { isPastRetention } from '../emails/computations/emails.ts';
import type { OutgoingFile } from '../model/file-to-send.ts';
import type { AccountRow } from '../model/mailbox.ts';
import type { NewEmailRow } from '../model/new-email.ts';
import { newMessageId } from '../replying/new-message-id.ts';
import type { Untransacted } from '../world.ts';

const words = (language: string): ForwardWords => {
  const { line, from, date, subject, to, cc } = interfaceWords('forward', language);
  return { line: line!, from: from!, date: date!, subject: subject!, to: to!, cc: cc! };
};

const addresses = (json: string): Address[] => (JSON.parse(json || '[]') as Address[]).filter((a) => a?.address);

/** The date of the email as the forward says it: in the member's language, in UTC, which it says. */
const when = (date: Date, language: string): string => `${new Date(date).toLocaleString(spoken(language), { dateStyle: 'full', timeStyle: 'short', timeZone: 'UTC' })} (UTC)`;

/** The forward of an email, as it leaves. */
const forwarding = (mailboxId: number, to: string, e: ToForward): Forwarding => ({
  orgId: e.orgId, by: e.by, mailboxId, to, step: 'closed', emailId: e.emailId, messageId: newMessageId(e.mailboxAddress), subject: forwardSubject(e.subject),
  html: forwardedHtml({ ...e, when: when(e.date, e.language), to: addresses(e.to), cc: addresses(e.cc) }, words(e.language)),
});

/** Begins the forwards a batch's rules asked, each of the first email of a thread it started. */
export async function beginForwards(db: Sql, mailboxId: number, forwards: (Forward & { thread: number })[]): Promise<void> {
  const toWhom = new Map(forwards.map((f) => [f.thread, f.to]));
  for (const email of await toForward(db, mailboxId, forwards)) await beginForward(db, forwarding(mailboxId, toWhom.get(email.thread)!, email));
}

/**
 * The files of the email a new email forwards, read again from the mailbox it leaves from, which that email is in: none, of one that
 * forwards none. One the mailbox does not give, or past the retention, throws: the forward does not leave without it, and is a draft
 * of its writer again, which says so.
 */
export async function forwardedFiles(world: Untransacted, kept: NewEmailRow, mailbox: AccountRow): Promise<OutgoingFile[]> {
  if (!kept.forwards_email_id) return [];
  const email = await world.db.transaction((tx) => forwardedEmail(tx, kept.forwards_email_id!));
  if (!email || isPastRetention(email.date, world.config.retentionDays)) throw new Error('the email forwarded is no longer kept');
  const listed = JSON.parse(email.attachments_json || '[]') as { name?: string }[];
  const provider = world.mail.providerFor(mailbox);
  if (!listed.length) return [];
  if (!provider.files) throw new Error('this kind of mailbox does not give its files');
  const files = await provider.files({ providerId: email.provider_id, folder: email.folder }, listed.map((_, place) => ({ place })));
  if (files.some((file) => !file)) throw new Error('a file of the email forwarded is no longer in the mailbox');
  return files.map((file, place) => ({ name: file!.name || listed[place]?.name || '', type: file!.type, content: file!.content }));
}
