# 0072 — A member writes an email that answers none

> **Partly superseded by [0078](0078-what-a-member-writes-is-kept-in-one-table.md)**: a new email has no table of its own any more. It is a row of `replies` that answers no email, and `new_emails` is the view of those rows.
>
> **Partly superseded by [0075](0075-a-new-email-is-written-on-the-board-one-looks-at.md)**: a new email has no page of its own any more. It is written on the board the member looks at, in the panel a thread opens in, and begins with what that board says; its card names whom it went to. The rest stands.

## Context

saras answered email and wrote none: a member who had to write to someone first left for their mail client, and the thread that followed came back through a fetch, to sort, with nothing that said it was theirs. The reply flow is all there: an editor, recipients, a draft kept as it is written ([0053](0053-a-draft-is-kept-as-it-is-written.md)), seven seconds to take a send back ([0060](0060-a-reply-sent-waits-seven-seconds-and-can-be-taken-back.md)), a path at the top right that says where a thread stands ([0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)). What was open is where such a thread stands once it left, and what saras keeps of it meanwhile.

## Decision

**A member writes a new email as they write a reply, and it begins a thread once it left, in the first step of the workflow unless they say another.**

- **A page, *New email***, reached from the navigation and from the menu at the top right of each column of a kanban, where what is done in a step is offered: from which mailbox when the member has several, To, Cc, Bcc, a subject, the same editor. Written from a column, it begins in the step of that column.
- **It is written, sent, then sorted, as a reply is.** The path at the top right says where the thread will stand, and takes another step while the email is written or leaving; a step picked while it is leaving has it leave first ([0067](0067-a-thread-is-moved-once-what-was-sent-has-left.md)). Sent, it waits the same seven seconds, with *Undo* and *Send now*; once it left, the page is the thread.
- **A module of its own, `composing`**, with its operations (SaveNewEmailAsDraft, SendNewEmail, UndoSendNewEmail, SendNewEmailNow, DiscardNewEmail, and DeliverNewEmail and DeliverDueNewEmails for the software) and two observations, ReadNewEmail and ReadNewEmails. They are not those of a reply: a reply is of an email, and this is of none.
- **A new email is its writer's alone**, kept in `new_emails` while it is written or leaving: a colleague does not see it. It is no thread yet, and nothing of it is in a mailbox. A member writes several, and the boards show each as a card ([0079](0079-a-member-writes-several-new-emails-each-with-its-card.md)).
- **The thread exists once the email left.** What the mailbox sent is kept as an email of a thread that it begins, with the thread of the host where it names one, and of what was kept for writing only who wrote it remains. A refusal by the mailbox makes it a draft again, which says why.
- **We began a thread that holds an email its mailbox sent that answers none**, and that email is its first, whatever the dates say: a copy to ourselves, or an answer a machine wrote at once, may be dated before it. It is said once (`beginsOurs`, `emails/computations/sides.ts`), and the email kept is dated when it is handed over.
- **A thread one of us began is in the lists until it is answered.** A list held what was received only; it also holds an email we sent that answers none, for as long as nothing was received in its thread. Its card says that we wrote last.
- **A reply to what we sent goes to whom we sent it**, and to its copies on *Reply all*: following up a thread nobody answered writes to them, and not to ourselves.
- **The AI corrects it and improves its style, on request**, and does not write it ([0079](0079-a-member-writes-several-new-emails-each-with-its-card.md)).

## Alternatives

- **Begin in their camp**, since we wrote and the next move is theirs. Proposed, and rejected by the product owner: the first step is where everything begins, the column says otherwise when it is meant, and sorting after Send is the gesture a reply already has.
- **A reply area with no email above it, in a dialog.** Rejected: a dialog over a board is a second place where one writes, with its own rules for leaving it; a page is where a draft waits and is found again.
- **Keep it as a thread from the first word, in a step of its own.** Rejected: every board, count and search would learn of threads that hold no email.
- **File the draft in the mailbox's Drafts.** Rejected as for a reply ([0045](0045-a-draft-waits-in-saras.md)).

## Consequences

- US-38 says it; the design, the page and the column's button.
- The specification has a module more, with two Backgrounds (`test/new-email-draft`, `test/new-email-leaving`), and the software a job more.
- `MailProvider` has `begin` beside `send`. Over Microsoft Graph it creates a message then sends it, and was run against no host yet. Graph numbers that message anew as it files it: until an answer comes, a reply in the thread asks Graph which message carries its Message-ID.
- A new email kept as a draft goes past retention, as the draft of a reply does, and with the membership it was written in.
- A thread we began whose only email is ours shows the mailbox as its sender on its card.
- Migration 0029 lets a row of `replies` answer no email, and makes the view `new_emails` of those rows ([0078](0078-what-a-member-writes-is-kept-in-one-table.md)); a server of the previous version finds its replies by their email, and none of these.

## What would reverse it

Members who begin most of their threads to say at once that the other side has the move: the first step would then be a detour, and a new email would begin in their camp unless a column says otherwise. Or new emails that wait by the handful: then they are a list, and perhaps threads.
