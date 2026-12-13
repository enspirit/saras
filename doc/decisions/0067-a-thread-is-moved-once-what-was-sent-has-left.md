# 0067 — A thread is moved once what its mover sent has left

> **Amends [0060](0060-a-reply-sent-waits-seven-seconds-and-can-be-taken-back.md)**: a reply that is leaving waited its seven seconds whatever its sender did next. It no longer waits when its sender moves the thread: the move has it leave first.

## Context

A member replies, presses Send, and says at once where the thread now stands: *In their camp*, or *Solved*. It is one gesture in two clicks, and the second comes well within the seven seconds the reply waits ([0060](0060-a-reply-sent-waits-seven-seconds-and-can-be-taken-back.md)).

What followed depended on the step. Moved where a reply is written, the reply left seven seconds later, from a thread nobody was looking at any more. Moved where none is written, it did not leave at all: it was a draft again, which said *Not sent*, in a thread just put away as solved. The member had said, by moving the thread, that they were done with it; saras heard the opposite.

## Decision

**When a member moves a thread with the path of its header while a reply they sent is leaving, that reply leaves at once, and the thread is moved after it left.**

- **The move is two operations of the browser, in that order**: SendReplyNow for each reply of the member that is leaving on the page, then MoveEmail. Nothing changes in the server: both exist, and each still checks what it checked.
- **The order is shown.** On the path, the step asked for is awaited: dashed, and beating. The row of the reply is brought into view, counts no more and says *Sending…*, without *Undo* and *Send now*; when the mailbox took it, it is ticked and says *Sent*, solid, for a little less than a second. Then the thread moves, as it always did.
- **A reply the mailbox refuses stops the move.** It is a draft again, its row says why, and so does the toast in the place of *Marked as…*: the thread stays where it is, with its reply to look at.
- **A reply whose time was up meanwhile is not hurried**: it left, or is leaving, and the thread is moved.
- **Only what the mover sent is hurried.** *Send now* is the sender's ([0060](0060-a-reply-sent-waits-seven-seconds-and-can-be-taken-back.md)): a colleague who moves the thread within those seconds moves it, and the reply meets what 0060 says of a thread moved meanwhile.
- **Moving is no longer a way to take a reply back by accident.** *Undo* is the way, and it is in the row until the move is asked.

## Alternatives

- **Leave it as it was.** Rejected: see the context.
- **MoveEmail delivers the reply itself, in the server.** One operation would hold both, for every client. Not taken now: MoveEmail holds one transaction and speaks to no mailbox, and would have to become an operation that waits for one; the interface is the only client that offers *Undo*, and it can say the order.
- **Refuse the move while a reply is leaving.** Rejected: the member would be told to wait seven seconds, or to press *Send now* first, which is what the software can do for them.
- **Move at once, and let the reply leave on its time from wherever the thread stands.** It needs the server to stop checking the step when a reply leaves. Rejected: the thread would read *Solved* and *We are sending* together, with *Undo* in a thread put away.
- **Ask.** Rejected for the reason 0060 gave: a question answered thirty times a day is not read.

## Consequences

- US-36 says it.
- A member who moves a thread gives up what is left of the seven seconds: the slip seen after the move is not taken back.
- Threads ticked in a list and moved together, or dragged on a kanban, are not concerned: no reply of theirs is on the page, and what 0060 says of a thread moved meanwhile still holds there.
- Nothing is specified anew in the operations suite: no operation changed.

## What would reverse it

Another client than this interface that offers both gestures, or the wish that a card dragged on the kanban does the same: the order would then be the server's to hold, in MoveEmail.
