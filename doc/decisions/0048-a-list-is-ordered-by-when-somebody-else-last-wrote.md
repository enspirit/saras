# 0048 — A list is ordered by when somebody else last wrote

> **Superseded by [0133](0133-a-list-is-ordered-by-the-newest-email.md)**: a list is ordered by the newest email of each thread, ours included; an answer takes its thread to the top. The mark of who wrote last stays.
>
> **Amended by [0080](0080-an-email-has-a-side-and-a-way-tells-ours-from-theirs.md)**: an email is ours by the way an organisation is told by, and by the one in use an email written from another connected mailbox is theirs.

## Context

A thread was dated by its newest email, the replies the mailbox sent among them ([0042](0042-a-sent-reply-is-an-email-of-its-thread.md)), and a list showed the most recent first. Answering a thread took it to the top of its box, of its board and of its column: the conversations a member had just dealt with stood above those still waiting, and a list reordered itself under the hand of who worked through it. Nothing on a line said whether its last email was the customer's or ours.

## Decision

- **An email is ours** when the mailbox sent it, or when it is written from the address of a mailbox connected in the organisation, whichever mailbox received it. Any other is somebody else's.
- **A thread is dated from the newest of its emails that is not ours**, and a list shows the most recent first, by that date: the boxes, a board as a list, and the columns of a board as a kanban. A thread where every email is ours is dated from its newest.
- **A line says when the last email of its thread is ours** (`lastIsOurs`): the text it shows is then ours, marked with the arrow of an email sent.

## Alternatives

- **Ours is what the mailbox sent, and nothing else.** Rejected: a copy to oneself, or a colleague answering from their own connected mailbox, is the organisation speaking, and would take the thread to the top as a customer's email does.
- **Order by the newest email, and only mark ours.** Rejected: it is what was, and the list still moves when one answers.
- **Keep both dates on the line.** Rejected then: one date is shown and sorted by; the dates of each email are in the thread. [Decision 0049](0049-a-thread-is-one-card-in-a-list-and-on-a-kanban.md) has since put on the card when the thread began and when its last email was written.

## Consequences

- Answering a thread leaves it where it was in its list; when the other side writes again, it comes first.
- The date of a thread is the one of the last email from somebody else, though its text is of the newest email, which may be ours and later. What a line shows of it has changed since: [decision 0049](0049-a-thread-is-one-card-in-a-list-and-on-a-kanban.md).
- Whether an email is ours is read from the mailboxes connected now: connecting or removing one changes what past emails are. Nothing is kept of it.
- In the thread itself, an email is still marked as sent when the mailbox sent it: one received from a colleague's address is ours in the list, and shown as received where it is read.
- Which email a reply answers, and which a proposal is written for, do not change: the newest the mailbox received.

## What would reverse it

A team that reads its lists as a journal of what happened last, its own answers included: then the order would be a choice of the list, and the mark would stay.
