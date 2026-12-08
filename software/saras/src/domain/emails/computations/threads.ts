// Pure: the thread an email belongs to, among the emails of one mailbox. The provider's thread
// when it gives one (Gmail, Microsoft Graph); otherwise the first Message-ID of References, which
// names the root of the conversation; otherwise the email's own Message-ID; otherwise the email
// alone. The migration that gives the emails kept before this one their thread computes the same
// key in SQL (migrations/0017-emails-belong-to-a-thread.ts): the two must agree.
import type { IncomingEmail } from '../../model/email.ts';

export const threadKeyOf = (email: Pick<IncomingEmail, 'providerId' | 'messageId' | 'threadId' | 'refs'>): string => {
  if (email.threadId) return `p:${email.threadId}`;
  const root = email.refs.trim().split(/\s+/)[0];
  if (root) return `m:${root}`;
  if (email.messageId) return `m:${email.messageId}`;
  return `e:${email.providerId}`;
};
