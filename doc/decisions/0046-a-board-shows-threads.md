# 0046 — A board shows threads

## Context

A box lists threads: one line for a conversation, read beside the list with its emails, the replies the mailbox sent among them, and one reply area for the latest email received ([0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md), [0042](0042-a-sent-reply-is-an-email-of-its-thread.md)). A board still listed emails ([0044](0044-an-attribute-says-something-of-a-thread.md)), and so did its kanban. A conversation of three emails took three lines of a board and three cards of a kanban, which moved together when one was dragged; opened from a board, an email was read alone, without what came before it or what was answered. There were two lists and two reading panes for one mail.

## Decision

- **A board shows the threads holding an email received that its filter keeps**, each once, as a box lists it: titled by its first email, dated by its newest, with the values of its attributes and how many emails it holds.
- **It counts threads**: in the menu, on the board, and when a filter is tried before a board keeps it.
- **A search in a board keeps the threads where one email the board keeps holds every word.**
- **The reading pane is the one of a box**: the thread, its emails unfolded as the address says, the reply area on the latest email received. A reply leaves the reader on the board, with the thread, and a move opens the next thread of the list, as in a box; in the kanban, where the thread is read in a panel over the columns, it closes the panel.
- **A card of the kanban is a thread**, dragged to say where it stands.
- **A thread of a board is ticked as an email was**, and named by the latest email it received: a selection still names emails, or a view (BulkMoveEmail, SetAttributeOfSelection).
- ReadEmailsOfBoard is now ReadThreadsOfBoard (`GET /api/boards/:id/threads`), and TryBoardFilter tells threads.

## Alternatives

- **Ask of the thread as a whole what the filter asks of an email**: every email must meet it, or the newest must. Rejected: a board on a sender must show the conversation that sender wrote in, whoever wrote last, and a board on keywords the conversation where the words were said once.
- **Keep the emails and group them by thread on screen.** Rejected: it is the two lists again, and a count that says neither how many emails nor how many conversations.

## Consequences

- A condition said the other way round (**is not**, **does not contain**) leaves a thread out only when it leaves out every email received in it: a conversation with one email that does not hold the word is still shown. On the attributes of the thread, which every email of it has, nothing changes.
- A board counts less than it did wherever a conversation holds several emails.
- A line of a board shows the first words of the newest email of its thread, as a line of a box does, and no longer the text around the word searched.
- What a selection changed is still counted in emails: those named, or those of the view.
- A box of threads is ticked as a board is: a thread is ticked by the email it names. It was not until [0157](0157-conversations-are-merged-into-one-card.md) gave a second reason to.
- The list of emails (ListEmails) is read by no screen; the suite reads the state of the emails through it.

## What would reverse it

A need to work on one email of a conversation from a board: the attachments received this month, each on its line, for instance. That would be another way of seeing a board, beside the list and the kanban, and not the list going back to emails.
