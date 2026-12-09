# 0042 — A sent reply is an email of its thread

## Context

A reply was kept as a record of its own: the text, the recipients and the mode, attached to the email it answers, in `replies`. The thread showed the email, and the reply appeared as a panel inside it. The reply was not an email: it had no place in a thread and no row in it. And a reply a member sent from their mail client, to an email saras holds, was not known to saras at all: the thread showed a question and no answer.

## Decision

- **What the mailbox sent in a thread is an email of that thread**, kept in the `emails` table and marked `sent`, whoever sent it: saras, or a mail client.
- **A reply sent from saras is kept at once**, in the transaction that records it: its folder is `sent`, its date the time it was sent, its subject and its recipients the reply's, and it names the email it answers (`In-Reply-To`).
- **A fetch reads the Sent folder of the mailbox** after its watched folder, and keeps the messages that join a thread saras holds: by the provider's thread, by the root of their `References`, or by the email they answer. A sent message that answers nothing saras holds is not kept: saras is for answering the mail received, and holds nothing else of a mailbox.
- **A reply is kept once.** A reply has the `Message-ID` saras gave it; the Sent folder gives the same message back, with the same identifier, and nothing new is kept.
- **The record of the reply stays in `replies`**, with its mode, its author and the reason of a change. `replies.email_id` names the email it answers.
- **A draft is not an email**: it stays a record until it is sent. It was filed in the mailbox's drafts, to be sent from a mail client; it waits in saras since, and is sent from there ([0045](0045-a-draft-waits-in-saras.md)).
- **A sent email moves nothing** ([0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)), and it is no email of a box or of a board: those hold what was received. The thread holds its messages in order, received and sent alike, counts them all, and is dated from the newest.

## Alternatives

- **Keep the reply as a record and draw it in the thread.** Rejected: a reply would be a second kind of message, to be ordered, counted and read on its own, and what a mail client sent would still be missing.
- **Keep a reply only when the Sent folder gives it back.** Rejected: saras would show a reply only once the mailbox gives it back, and not at once.
- **Keep everything of the Sent folder.** Rejected: mail that answers nothing saras holds is none of its business, and would be given to it for nothing.

## Consequences

- The Sent folder is found by its special use (IMAP `\Sent`), the label `SENT` (Gmail) or the well-known folder `sentitems` (Microsoft Graph). A mailbox that names none is fetched as before, and its threads hold the replies saras sent.
- Of the Sent folder, the headers of what was sent since the days the mailbox looks back are read; the whole message, only of those that join a thread.
- The outgoing message carries its `Message-ID` (`OutgoingReply.messageId`), built by the one place that builds replies (`src/tooling/mail/mime.ts`). A provider that gives a sent message another identifier than the one it was handed would have the reply kept twice in its thread. Microsoft Graph gives its own to the draft it sends, and that one is kept; Gmail is taken to keep the one it is given. Neither is held by a suite, since no stack talks to a real host: it is the first thing to look at on the QA stack.
- A thread tells of each email whether it was sent, and the reply area is the one of its newest email received.

## As built

See `src/domain/replying/hand-over.ts` and `src/domain/emails/state/sent-replies.ts` (a reply kept with the mailbox's acceptance), `src/domain/mailboxes/fetch-mailbox.ts` (the Sent folder, after the watched one) and `src/domain/emails/computations/threads.ts` (`sentIsWanted`: which sent messages are kept).

## What would reverse it

Members who want to read in saras what they sent on their own, to nobody saras knows: then the Sent folder is a folder to watch like another, which is a different feature from this one.
