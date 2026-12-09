# 0042 — A sent reply is an email of its thread

## Context

A reply was kept as a record of its own: the text, the recipients and the mode, attached to the email it answers, in `replies`. The thread showed the email, and the reply appeared as a panel inside it. The reply was not an email: it had no place in a thread, no row in the list, and no box of its own. Once the reply is in the mailbox's Sent folder, it is a message like any other, and a later fetch of that folder would keep it as an email a second time.

## Decision

- **A reply that is sent is kept as an email**, in the `emails` table, of the mailbox it was sent from, in the thread of the email it answers. Its folder is `sent`, its date the time it was sent, its subject the reply's, and its references the ones of the email it answers.
- **The reply has the Message-ID saras gave it.** The mailbox receives that identifier in the message; a later fetch of the Sent folder meets the same identifier and keeps nothing new.
- **The record of the reply stays in `replies`**, with its mode, its author, the reason of a change, and the email kept for it (`replies.message_email_id`). `replies.email_id` still names the email it answers.
- **A draft is not an email**: it is in the mailbox's drafts, and it stays a record until it is sent. Only what has been handed to the mailbox as sent becomes an email of the thread.
- **The thread holds its messages in order**, received and sent alike. Its standing is still the rule's: a sent reply does not set it by itself.

## Alternatives

- **Keep the reply as a record and draw it in the thread.** Rejected: a reply would be a second kind of message, to be ordered, counted, searched and read on its own: the thread would need both.
- **Keep the reply as an email only when it is fetched again from the Sent folder.** Rejected: saras would show a reply only once the mailbox gives it back, and not at once.

## Consequences

- Migration 0022 adds `replies.message_email_id`. The replies kept before have none, and read as they did.
- The outgoing message carries its Message-ID (`OutgoingReply.messageId`), built by the one place that builds replies (`src/tooling/mail/mime.ts`).
- A thread lists its sent replies as emails: counted, searched and tagged *Sent from saras*.

## As built

See `src/domain/replying/hand-over.ts` (the reply is kept with the mailbox's acceptance, in the same transaction that records it) and `src/domain/emails/state/emails.ts` (`keepSent`).
