// What a member of a demo wrote from saras before anyone looks, through the API, as in the interface: a file attached to the
// reply begun; an email that answers none, sent with a file, so that the demo holds a thread we began, whose card says whom it
// went to; and another one that waits as their draft, with its file, behind New email (decisions 0072, 0073, 0075).
import type { Call } from './api.ts';
import type { Party, Standing } from './conversation.ts';

/** An email that answers none, as a member wrote it from saras. */
export interface Written {
  subject: string;
  to: Party;
  html: string;
  /** The name of the PDF attached to it. */
  file: string;
  /** The step its thread begins in; when it says none, the first: to sort. */
  standing?: Standing;
  /** The topic its thread begins with, by the place of the value among the values of the attribute, from 1. */
  topic?: number;
}

/** What a demo holds of what was written from saras. */
export interface Writings {
  /** The name of the PDF attached to the reply begun. */
  onReply: string;
  /** Sent: the thread it began is in the demo. */
  sent: Written;
  /** Kept as a draft: New email opens it. */
  waiting: Written;
}

/** A PDF of a few bytes, as a browser gives a file: in base64. */
const pdf = (name: string) => ({ name, type: 'application/pdf', content: Buffer.from('%PDF-1.4\n%demo\n').toString('base64') });

/** A new email as the API takes it, from the mailbox of the demo. */
const given = ({ subject, to, html, standing, topic }: Written, mailboxId: number, topicKey: string) =>
  ({ mailboxId, subject, html, to: [to.address], cc: [], bcc: [], step: standing ?? 'sort', attributes: topic ? { [topicKey]: { value: String(topic) } } : {} });

/** Writes what the demo says was written: the file of the reply begun (`replyTo`, its email), the email sent, which leaves at once, then the one that waits. */
export async function writeSome(call: Call, { onReply, sent, waiting }: Writings, { replyTo, mailboxId, topicKey }: { replyTo: number; mailboxId: number; topicKey: string }): Promise<void> {
  await call('POST', `/emails/${replyTo}/attach-file`, pdf(onReply));
  const { id } = await call('POST', '/new-email/attach-file', pdf(sent.file));
  await call('POST', '/new-email/send', { ...given(sent, mailboxId, topicKey), id });
  await call('POST', '/new-email/send-now', { id });
  const kept = await call('POST', '/new-email/save-as-draft', given(waiting, mailboxId, topicKey));
  await call('POST', '/new-email/attach-file', { ...pdf(waiting.file), id: kept.id });
}
