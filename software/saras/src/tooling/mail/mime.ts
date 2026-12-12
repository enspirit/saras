import MailComposer from 'nodemailer/lib/mail-composer/index.js';
import { composeReplyBody, composeReplyHtml, replyReferences, replySubject } from '../../domain/replying/computations/reply.ts';
import { formatAddress, htmlToText } from '../text.ts';
import type { OutgoingFile } from '../../domain/model/file-to-send.ts';
import type { Sender } from '../../domain/model/mailbox.ts';
import type { OutgoingNewEmail } from '../../domain/model/new-email.ts';
import type { OutgoingReply } from '../../domain/model/reply.ts';

type Leaving = OutgoingReply & { account: Sender };

/** Who writes, to whom, and the headers that attach the reply to its thread. */
function headersOf({ account, email, to, cc, bcc, messageId }: Leaving) {
  const references = replyReferences(email);
  return {
    from: formatAddress({ name: account.display_name, address: account.email }),
    to,
    cc: cc?.length ? cc : undefined,
    bcc: bcc?.length ? bcc : undefined,
    subject: replySubject(email.subject),
    messageId,
    inReplyTo: email.messageId || undefined,
    references: references.length ? references : undefined,
  };
}

/** The files a message carries, as its composer takes them. */
const attached = (files: OutgoingFile[]) => (files.length ? files.map(({ name, type, content }) => ({ filename: name, contentType: type, content })) : undefined);

/**
 * Build the RFC 822 reply as a Buffer: threading headers, and the reply with the quoted
 * original both as HTML and as the plain text a mail client may prefer.
 *
 * The blind copies are in no header of it, unless `namingBcc`: that is the message for a mailbox's own
 * copy, or for a host that reads the recipients in the headers and takes that one out of what it delivers.
 */
export async function buildRawReply(reply: Leaving, { namingBcc = false } = {}): Promise<Buffer> {
  const { email, html, language } = reply;
  const text = composeReplyBody(htmlToText(html), email, language);
  return built({ ...headersOf(reply), text, html: composeReplyHtml(html, email, language), attachments: attached(reply.files) }, namingBcc);
}

/** The RFC 822 message of what a composer is given, as a Buffer. */
async function built(mail: ConstructorParameters<typeof MailComposer>[0], namingBcc: boolean): Promise<Buffer> {
  const message = new MailComposer(mail).compile();
  message.keepBcc = namingBcc;
  const raw = await message.build();
  // The composer keeps the line breaks of the text as typed; mail servers expect CRLF throughout.
  return Buffer.from(raw.toString('latin1').replace(/\r?\n/g, '\r\n'), 'latin1');
}

/**
 * Build an email that answers none as a Buffer: no threading header, its text as HTML and as the plain text a mail
 * client may prefer. The blind copies are named as in a reply: only where `namingBcc` says so.
 */
export function buildRawNewEmail({ account, subject, to, cc, bcc, html, messageId, files }: OutgoingNewEmail & { account: Sender }, { namingBcc = false } = {}): Promise<Buffer> {
  const from = formatAddress({ name: account.display_name, address: account.email });
  return built({ from, to, cc: cc.length ? cc : undefined, bcc: bcc.length ? bcc : undefined, subject, messageId, text: `${htmlToText(html).trimEnd()}\n`, html, attachments: attached(files) }, namingBcc);
}
