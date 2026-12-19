# 0116 — The menu counts the boards with the threads alone, and reads no email

> Second of the changes of [the proposal of the board folders](https://claude.ai/artifact/7wiG7v84kyc4uhULpxMgQw), after [0115](0115-a-board-filters-as-its-filters-menu-does.md).

## Context

ListBoards counted each board by meeting its filter with every email a member may see, and what changed since a moment by a second read of the emails that came in since ([0086](0086-a-last-visit-is-of-a-board.md)): 1.1 s a board on 100,000 emails in 40,000 threads, and up to 2.7 s for what changed over thirty days. The board folders put more entries in the menu, a sub-board per value. The product owner asked that the menu show without heavy queries, and without reading emails: "if that means we don't count, then we don't count". And never two numbers on one entry.

Since [0115](0115-a-board-filters-as-its-filters-menu-does.md), where a thread stands, its values and its mailbox are all a board can say beyond whose turn it is, and all three are columns of `threads`.

## Decision

**The menu counts every board in one statement over the threads a member may see, and reads no email. A board that filters on whose turn it is says no number.**

- A count per board is a `count(*) FILTER (WHERE …)` of that statement: its cost follows the number of threads, not of boards or emails.
- **A thread says when something last came into it** (`threads.came_at`): of its emails, the latest moment one was both dated and kept by saras, which is what a change since a moment is ([0085](0085-an-email-is-dated-when-it-came-into-its-mailbox.md)). What changed on a board is counted in the same statement, from it. The database keeps it, by a trigger on `emails`, whichever server writes one.
- **Who wrote last and a reply being drafted are facts of the emails**: a board that filters on one has no `count` in ListBoards, CreateBoard and EditBoard, and its entry no number. Its head still counts what it shows, as ReadProcess reads it.
- An entry says one number: how many threads, or while what changed is highlighted, how many changed, in its place (as `NavItem` did already).

## Alternatives

- **Keep who wrote last in a column of the thread too.** Whose an email is depends on the addresses of every mailbox of the organisation ([0080](0080-an-email-has-a-side-and-a-way-tells-ours-from-theirs.md)): a column would be wrong the moment a mailbox is connected, and written from every place that sends or fetches. Not counting those boards is what the product owner allowed.
- **Count in the browser from what it read.** It reads a hundred threads a step, not every board.
- **Keep counting from the emails, with a budget past which the menu says no numbers.** The cost would still grow with the boards; the threads are enough.

## Consequences

- Migration 0048 adds `threads.came_at`, fills it from the emails, an index on `(account_id, came_at)` and the trigger. A server of the version before writes emails as it did; the column follows.
- `count` of a board is optional in the specification (`Board`), ListBoards says when it is missing, and EditBoard's example of a board on who wrote last says no number.
- The steps of All conversations are still counted by ReadProcess, in its one statement ([0094](0094-the-process-is-read-in-one-statement.md)): they move to ListBoards when All conversations becomes a board.

## What would reverse it

Members who keep boards on who wrote last and miss their number: then whose turn it is becomes a column of the thread, kept wherever an email is written and when a mailbox is connected.
