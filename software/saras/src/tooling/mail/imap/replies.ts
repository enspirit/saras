// Handing a reply, or an email that answers none, to a mailbox reached by its servers: sent over SMTP.
import type { Email } from '../../../domain/model/email.ts';
import type { ImapCredentials, Sender, SentAs } from '../../../domain/model/mailbox.ts';
import type { OutgoingReply } from '../../../domain/model/reply.ts';
import type { OutgoingNewEmail } from '../../../domain/model/new-email.ts';
import { buildRawNewEmail, buildRawReply } from '../mime.ts';
import { smtpTransport, withFolder, withMailbox } from './connection.ts';
import { sentFolderOf } from './sent.ts';

/** Gmail files SMTP submissions in "Sent" by itself; appending would duplicate. */
const filesSentItself = (cfg: ImapCredentials): boolean => /g(oogle)?mail\./i.test(cfg.imap.host);

const copyToSent = (cfg: ImapCredentials, raw: Buffer): Promise<void> =>
  withMailbox(cfg, async (client) => {
    const sent = await sentFolderOf(client);
    if (sent) await client.append(sent, raw, ['\\Seen']);
  });

async function flagAnswered(cfg: ImapCredentials, email: Email): Promise<void> {
  const [validity, uid] = email.providerId.split(':');
  if (!uid) return;
  await withFolder(cfg, email.folder, async (folder, uidValidity) => {
    if (uidValidity === validity) await folder.messageFlagsAdd(uid, ['\\Answered'], { uid: true });
  });
}

/** Copy the reply to the Sent folder and flag the original as answered. */
async function fileSentCopy(cfg: ImapCredentials, raw: Buffer, email: Email): Promise<void> {
  if (!filesSentItself(cfg)) await copyToSent(cfg, raw);
  await flagAnswered(cfg, email);
}

/**
 * The blind copies are recipients of the envelope and in no header of what leaves. The copy the mailbox keeps
 * names them, as a mail client's does: only who may open the mailbox reads it.
 */
export async function send(account: Sender, cfg: ImapCredentials, reply: OutgoingReply): Promise<SentAs> {
  const raw = await buildRawReply({ account, ...reply });
  const kept = reply.bcc.length ? await buildRawReply({ account, ...reply }, { namingBcc: true }) : raw;
  await smtpTransport(cfg).sendMail({ envelope: { from: account.email, to: [...reply.to, ...reply.cc, ...reply.bcc] }, raw });
  // The mail is sent. What follows is bookkeeping in the mailbox and must not fail the send.
  await fileSentCopy(cfg, kept, reply.email).catch(() => {});
  return { messageId: reply.messageId };
}

/** An email that answers none, sent as a reply is: the blind copies in the envelope alone, and a copy filed in what the mailbox sent. */
export async function begin(account: Sender, cfg: ImapCredentials, email: OutgoingNewEmail): Promise<SentAs> {
  const raw = await buildRawNewEmail({ account, ...email });
  const kept = email.bcc.length ? await buildRawNewEmail({ account, ...email }, { namingBcc: true }) : raw;
  await smtpTransport(cfg).sendMail({ envelope: { from: account.email, to: [...email.to, ...email.cc, ...email.bcc] }, raw });
  if (!filesSentItself(cfg)) await copyToSent(cfg, kept).catch(() => {});
  return { messageId: email.messageId };
}
