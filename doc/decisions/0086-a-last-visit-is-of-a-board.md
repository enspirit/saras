# 0086 — A last visit is of a board, and the process and its steps share one

> **Superseded by [0106](0106-a-member-has-one-last-visit-and-one-since-control.md)**: a member has one last visit, whichever board they look at, and one control for it. What is said here of the counts of the menu, read apart, and of the thirty days stands.

## Context

A board highlights what changed since the member's last visit ([0083](0083-a-member-is-told-what-changed-since-they-last-looked.md)), and one moment was kept for the whole of a membership. A member with several boards does not look at them together: one is theirs to follow all day, another is opened on Monday. With one moment, opening the first told saras that the second had been seen, and what had changed there since Monday was no longer highlighted. *I have seen everything*, said on one board, said it of all. 0083 named it as what would reverse it: a moment per board.

The steps of the menu are not boards apart: each counts, in blue, how many of its conversations changed, and those counts are the columns of All conversations read one at a time. Given a visit each, a step opened would stop counting while the kanban still highlighted its cards.

## Decision

**A last visit is of a place: a board a member kept, or the process, which All conversations and its steps share. What a member chose to highlight stays one choice, the same everywhere.**

- **A place has its own last visit.** LookIn names the board on screen, or nothing for the process and its steps, and answers when the last visit to that place ended. Half an hour away from a place ends a visit to it, whatever was looked at elsewhere meanwhile.
- **The server keeps it, and decides it.** Of each place: when it was last looked at, and when the visit before ended. The rule of the half hour was the browser's, which kept the moment (`saras.looked`); it is now the server's, so that two browsers of one member highlight the same conversations, and the browser keeps nothing.
- **A board never looked at goes by the process.** Its first visit highlights what All conversations does, rather than nothing: a member who makes a board sees at once what changed in it.
- ***I have seen everything* is said of the board on screen**, and kept by the server: on All conversations or a step, of the process.
- **The menu counts its steps from the visit of the process**, whichever board is on screen: ReadProcess takes the moment of the menu apart from the moment of the threads, and LookIn answers both.
- **A board a member kept counts in blue what changed since its own last visit**, as a step does since that of the process: opening it shows those conversations highlighted. ListBoards is asked since the last visit, and takes the moment of each board from what the server keeps; asked since a span of the clock, the same moment for all. No moment goes further back than thirty days.
- **What changed is counted in a read of its own, of what changed only.** The threads that hold an email that came in since the oldest of the moments are found by the date of their emails (migration 0034, an index), and only their emails are met with the filters of the boards. What it costs follows what came in, not what the mailboxes hold.
- **The lens is not per board.** The moment chosen (the last visit, the last hour, nothing) and whether the rest is faded or left out are a way of reading, not a fact of a board: a member who chose *today* on one reads the next the same way.

## Alternatives

- **One visit for everything** (0083). What this record reverses: a board seldom opened never highlights anything.
- **A visit per step as well.** The blue counts of the menu would then disagree with the kanban they are the columns of.
- **The lens per board too.** A member who turns the highlight off would have to turn it off on every board, and none of it is asked for.
- **Counting what changed with the counts of the boards, in the one read ListBoards made.** Every email of the organisation is then met twice with every filter. Measured on PostgreSQL 16, 100,000 emails in 40,000 threads, 20 boards: that read takes 22 s as it is (1.1 s a board: each filter says again what a received email is), and what changed, read apart, 13 ms since two hours ago, 24 ms since the evening before, 47 ms since three days, 0.2 s since seven, 1.6 to 2.7 s since thirty.
- **No bound, or seven days.** Unbounded, a member back after a year has every email read again for the menu; at seven days, the menu would count less than the board highlights after two weeks away.
- **A table of looks**, a row per member, organisation and board. *Generalise `memberships.looked_at`*: a look is a fact of the membership as that column was, read and written whole with it, and never joined to anything; what a table would add is a foreign key to the board, which the fifty most recent places kept make unnecessary. The column becomes a map, as the order of a member's boards is one (`users.board_order_json`).
- **Kept with the board** (`boards`). A board shared is looked at by several members, each at their own time.

## Consequences

- Migration 0033 adds `memberships.looks_json`, a map of the places looked at, and carries `looked_at` into it as the visit of the process. `looked_at` stays, unread: a server of the previous version still writes it, and what it writes is not seen by this one, whose members start their visit of the process again from what the migration carried. A later migration drops it.
- What sweeps a membership sweeps its looks with it, being a column of it: the end of a membership, the deletion of an organisation. A board deleted leaves its look until fifty more recent ones push it out; a number is never given twice, so nothing reads it again.
- Migration 0034 adds an index on the date of the emails; without it what changed is found by reading every email's date, 45 ms more on the same measure, and more as the mailboxes grow. That an email came in since a moment is said of its date and of when saras kept it, each apart, so that the index serves.
- The browser reads the boards again once a minute at most while a member goes from page to page, and at once when they choose another moment or say they have seen everything.
- LookIn does not ask whether the board named is one the member sees: `access` comes before `boards`, and what is kept is a time of the member, theirs alone, against a number.
- The browser no longer keeps `saras.looked`; what it was told lives as long as the page.
- [User stories](../1-user-stories.md), the specification of LookIn and ReadProcess, and the seeds say it.

## What would reverse it

Members who say *I have seen everything* and are surprised that another board still highlights: then it is said of all places at once. Or boards so many that fifty places are too few. For the counts of the menu: a member back after weeks who waits for it, which the measure above says takes seconds at thirty days; the bound is then shortened.
