// Pure: the thread an email belongs to, among the emails of one mailbox. The provider's thread
// when it gives one (Gmail, Microsoft Graph); otherwise the first Message-ID of References, which
// names the root of the conversation; otherwise the Message-ID In-Reply-To names, the email it
// answers; otherwise the email's own Message-ID; otherwise the email alone.
// Where In-Reply-To answers an email kept already, keepFetched joins that email's thread rather
// than this key (the parent may be a reply of its own). The migration that gives the emails kept
// before their thread (migrations/0017-emails-belong-to-a-thread.ts) computes the same key in SQL
// for the emails it has: those kept before In-Reply-To was kept, which have no answer to read.
import type { ThreadHeaders } from '../../model/email.ts';

export const threadKeyOf = (email: ThreadHeaders): string => {
  if (email.threadId) return `p:${email.threadId}`;
  const root = email.refs.trim().split(/\s+/)[0];
  if (root) return `m:${root}`;
  const parent = (email.inReplyTo || '').trim().split(/\s+/)[0];
  if (parent) return `m:${parent}`;
  if (email.messageId) return `m:${email.messageId}`;
  return `e:${email.providerId}`;
};

/** What saras keeps of a mailbox's threads: their keys, and the Message-IDs of their emails. */
export interface ThreadsKept {
  keys: Set<string>;
  messageIds: Set<string>;
}

/** The Message-ID an email answers, when it has no References to name its thread by. */
const answeredBy = (email: ThreadHeaders): string => (email.refs.trim() ? '' : (email.inReplyTo || '').trim().split(/\s+/)[0] ?? '');

/**
 * Whether a message the mailbox sent is wanted: it joins a thread that is kept (by its key, or by the email it answers), and is not
 * kept itself. A sent message starts no thread: what a member writes to someone on their own is not saras's to keep.
 */
export const sentIsWanted = ({ keys, messageIds }: ThreadsKept, email: ThreadHeaders): boolean =>
  !(email.messageId && messageIds.has(email.messageId)) && (keys.has(threadKeyOf(email)) || messageIds.has(answeredBy(email)));
