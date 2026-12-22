# 0133 — A list is ordered by the newest email

> **Supersedes [0048](0048-a-list-is-ordered-by-when-somebody-else-last-wrote.md)**, which dated a thread from the newest of its emails that is theirs.

## Context

A thread was dated from the last email somebody else wrote in it ([0048](0048-a-list-is-ordered-by-when-somebody-else-last-wrote.md)), so that answering a thread left it where it was in its box, its board and its column. Its card, though, says when its newest email was written, ours included ([0049](0049-a-thread-is-one-card-in-a-list-and-on-a-kanban.md)): a card that says 10:50 stood below one that says 09:00, and a thread just answered sank under older ones. The product owner asked that the most recent emails always be on top, even when we wrote last.

## Decision

**A thread is dated from its newest email, whoever wrote it**, and a list shows the most recent first by that date: the boxes, a board as a list, the columns of a kanban, and the process as one list. Answering a thread takes it to the top; when the other side writes again, it is there too.

- The date a list is ordered by is the date its card shows (`date` and `lastDate` of a thread are the same moment).
- Who wrote last is still said on the card and filtered on, as the way of the organisation tells it ([0080](0080-an-email-has-a-side-and-a-way-tells-ours-from-theirs.md)); it no longer orders anything.

## Alternatives

- **Keep the order of 0048.** The list holds still while a member answers down it. Rejected by the product owner: the order disagreed with the time on each card, and read unlike every mail app.
- **Let each board choose its order**, as 0048 named under what would reverse it. Rejected for now: a setting on every board, kept in the database, for a need nobody has voiced; a board filters on who wrote last when it wants only the threads waiting on us.

## Consequences

- `LAST_WRITTEN` in `emails/state/threads.ts` and the process (`emails/state/process.ts`) order by the newest email; no migration.
- The specification of `ListThreads` says a thread is dated from its newest email, and the examples of `TryBoardFilter` put the thread replied in first; [US-91](../1-user-stories.md#us-91--work-from-a-board) and [us and them](../7-us-and-them.md) say so too.
- A server of the previous version on the same database orders as 0048 did until it is replaced; nothing is kept of the order.

## What would reverse it

Members who lose their place as their own answers reshuffle the list they work down. Then the order of 0048 would come back, as a choice of the board.
