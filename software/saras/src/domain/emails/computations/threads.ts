// Pure: the thread an email belongs to, among the emails of one mailbox. The provider's thread
// when it gives one (Gmail, Microsoft Graph); otherwise the first Message-ID of References, which
// names the root of the conversation; otherwise the Message-ID In-Reply-To names, the email it
// answers; otherwise the email's own Message-ID; otherwise the email alone.
// Where In-Reply-To answers an email kept already, keepFetched joins that email's thread rather
// than this key (the parent may be a reply of its own). The migration that gives the emails kept
// before their thread (migrations/0017-emails-belong-to-a-thread.ts) computes the same key in SQL
// for the emails it has: those kept before In-Reply-To was kept, which have no answer to read.
import type { IncomingEmail } from '../../model/email.ts';

export const threadKeyOf = (email: Pick<IncomingEmail, 'providerId' | 'messageId' | 'threadId' | 'refs' | 'inReplyTo'>): string => {
  if (email.threadId) return `p:${email.threadId}`;
  const root = email.refs.trim().split(/\s+/)[0];
  if (root) return `m:${root}`;
  const parent = (email.inReplyTo || '').trim().split(/\s+/)[0];
  if (parent) return `m:${parent}`;
  if (email.messageId) return `m:${email.messageId}`;
  return `e:${email.providerId}`;
};
