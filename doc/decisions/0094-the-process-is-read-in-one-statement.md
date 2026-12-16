# 0094 — The process, a box and an email are each read in one statement

> **Follows [0093](0093-a-move-reads-the-board-once-and-says-its-step-at-once.md)**, which read the board once after a move: each reading was still eight statements.

## Context

`ReadProcess` (`POST /boards/process`), what the kanban of the process and a board a member kept are read with, took about 600 ms in production. It ran eight statements, one after the other: one that counted, step by step, the threads asked, those with a reply waiting and those that changed; then, for each of the five steps, its hundred most recent threads; then what changed in those; then what the menu counts of each step, and what changed in each. Each statement went again through the emails of every thread the member may see, and worked out again, email by email, whose each one is.

## Decision

- **One statement reads the process** (`processRead`, `software/saras/src/domain/emails/state/process.ts`). Each thread the member may see is read once, from its emails: whether one meets what is asked, whether one meets it with a reply waiting, and when somebody else last wrote in it. What each step counts follows from those rows, and so does what the menu counts; the most recent threads of each step are ranked among them (`row_number() OVER (PARTITION BY status …)`), then told as a list tells a thread (`THREAD_LINE`), with what changed in each.
- **The answer is the same.** The conditions of a filter, of whose turn it is and of a search are those of before (`conditionsOf`, `searchConditions`, `turnConditions`), in the same words; the threads with a reply waiting share their parameters, since whose turn it is takes none. Old and new gave the same answer on the demo: the process across filters, searches and moments, a box across steps, searches and whose turn it is, every email read; the operations suite holds the rest.
- **A box is read with the same statement** (`ListThreads`, `GET /threads`): the threads of a step, or of every step, ranked among all rather than step by step; four statements become one.
- **An email is read with what waits for it** (`ReadEmail`, `GET /emails/:id`): the proposal to resume, its latest reply and the files waiting are columns of the statement that reads the email (`WHAT_WAITS`); six statements become two, the prompts of the organisation being the other.
- **Every request reads its session and its organisation together** (`signedInBy`): two statements become one.
- **The schema does not change.**

## Alternatives

- **Keep on the thread what is worked out of its emails** (when somebody else last wrote, its newest email, the one a reply answers, whose turn it is), written as emails are fetched, sent, moved and erased. A read would then touch only the threads it shows. Not taken now: every writer of an email would have to keep those columns right, and the product owner's point was the eight statements, not one slow one. It is the next step if one statement is still slow on a large mailbox.
- **Run the eight statements side by side.** Rejected: one connection runs one statement at a time, and each still reads every email.

## Consequences

- Counted on every request of the operations suite, the session included: the process 2 statements instead of 10, a box 2 instead of 5 to 7, an email 3 instead of 8, and every request one fewer. On the demo, the process in about 12 ms instead of 55.
- `ListBoards` (the menu) reads its boards, then counts what each shows: the count depends on each board's filter, which is read first. The writes read what they change before changing it. Neither is rewritten here.

## What would reverse it

A process whose one statement is slower than the eight were, on a real mailbox: Postgres planning the whole of it worse than its parts.
