# 0082 — A board highlights what changed since a moment

> **Partly superseded by [0087](0087-a-board-header-says-the-board-above-what-narrows-it-below.md)**: the control of a moment is beside the title of a board, and says how many changed. The rest stands.

## Context

A member coming back to saras asked what moved while they were away: which conversations got an email, which got an answer of ours, and in which steps. A board said where each conversation stands and who wrote last ([0059](0059-theirs-is-solid-ours-is-hollow.md), [0063](0063-the-process-is-a-kanban-and-the-first-thing-seen.md)), and a card when its last email was written, but nothing said what changed since a given moment. Several ways were drawn and compared: a read and unread state per email, a timeline, a dashboard, and a moment chosen on the board. The product owner chose the last, with a configurable moment, so that it serves as a time machine too.

## Decision

**A board highlights what changed since a moment the member chooses; nothing else is kept.**

- **A change is an email that came into its mailbox after the moment** ([0085](0085-an-email-is-dated-when-it-came-into-its-mailbox.md)), theirs that came in or ours that left. A move between steps, a value set and a draft are not changes: what a thread is now says them.
- **The moment is chosen in a control of the board** (`SinceControl`): the last 15 minutes, hour, 4 hours, today, since yesterday, the last 7 days; or nothing. Then whether what did not change is faded or left out. The choice is the browser's, as the language is.
- **ListThreads and ReadProcess take `changedSince`**: each thread changed says how many of its emails written after it are theirs, how many ours, and the member who sent the newest of ours from saras; and the answer counts how many threads changed in each step.
- **A card says it in the place of its count**: *● 2 new of 7*, *○ sent by Marc*; a column of the kanban and a step of the menu show a badge of how many changed in the place of their count.
- **The boards of the workflow have it; a board kept does not yet**, nor may a board keep a moment as a condition.

## Alternatives

- **Read and unread, per member and per email.** What every mail program does, and what a shared mailbox makes confusing: read by whom? It is a table of every email for every member, written at each opening, and it says what a member saw, not what changed. A team works on conversations, not on emails one reads.
- **A timeline of the organisation.** Tells what changed, in order, but beside the board rather than on it: a member goes back and forth between the two.
- **A dashboard.** Counts what changed, and leaves the member to find which conversations. It could follow, built on the same answer.
- **Generalise the filter of a board**, with a condition "changed since". A board kept would then hold a moment that moves with the clock, and the process could not fade what does not match. Kept open for a board ("changed in the last 4 hours"), not in this step.

## Consequences

- `ThreadSummary` has `changes` and `ThreadsOfBox` has `changed`, both only when a moment is asked; `ThreadsAsked` and `ProcessAsked` take `changedSince`, a `Datetime`.
- No table, no column: a moment is a condition on the dates of emails, and who sent ours is read from the reply that carries its Message-ID.
- A server of the previous version is not asked `changedSince`, and does not tell what it does not know.
- The moment the member last looked, the default, comes with its own record and a column of the membership ([0083](0083-a-member-is-told-what-changed-since-they-last-looked.md)).

## What would reverse it

Members who want to know what they personally have not opened yet, rather than what changed: that is read and unread, and a model of its own.
