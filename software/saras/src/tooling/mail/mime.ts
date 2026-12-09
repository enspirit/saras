import MailComposer from 'nodemailer/lib/mail-composer/index.js';
import { composeReplyBody, composeReplyHtml, replyReferences, replySubject } from '../../domain/replying/computations/reply.ts';
import { formatAddress, htmlToText } from '../text.ts';
import type { Sender } from '../../domain/model/mailbox.ts';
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
  const message = new MailComposer({ ...headersOf(reply), text, html: composeReplyHtml(html, email, language) }).compile();
  message.keepBcc = namingBcc;
  const raw = await message.build();
  // The composer keeps the line breaks of the text as typed; mail servers expect CRLF throughout.
  return Buffer.from(raw.toString('latin1').replace(/\r?\n/g, '\r\n'), 'latin1');
}
