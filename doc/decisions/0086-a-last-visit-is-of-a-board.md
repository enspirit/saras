# 0086 — A last visit is of a board, and the process and its steps share one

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
- **The lens is not per board.** The moment chosen (the last visit, the last hour, nothing) and whether the rest is faded or left out are a way of reading, not a fact of a board: a member who chose *today* on one reads the next the same way.

## Alternatives

- **One visit for everything** (0083). What this record reverses: a board seldom opened never highlights anything.
- **A visit per step as well.** The blue counts of the menu would then disagree with the kanban they are the columns of.
- **The lens per board too.** A member who turns the highlight off would have to turn it off on every board, and none of it is asked for.
- **A table of looks**, a row per member, organisation and board. *Generalise `memberships.looked_at`*: a look is a fact of the membership as that column was, read and written whole with it, and never joined to anything; what a table would add is a foreign key to the board, which the fifty most recent places kept make unnecessary. The column becomes a map, as the order of a member's boards is one (`users.board_order_json`).
- **Kept with the board** (`boards`). A board shared is looked at by several members, each at their own time.

## Consequences

- Migration 0033 adds `memberships.looks_json`, a map of the places looked at, and carries `looked_at` into it as the visit of the process. `looked_at` stays, unread: a server of the previous version still writes it, and what it writes is not seen by this one, whose members start their visit of the process again from what the migration carried. A later migration drops it.
- What sweeps a membership sweeps its looks with it, being a column of it: the end of a membership, the deletion of an organisation. A board deleted leaves its look until fifty more recent ones push it out; a number is never given twice, so nothing reads it again.
- LookIn does not ask whether the board named is one the member sees: `access` comes before `boards`, and what is kept is a time of the member, theirs alone, against a number.
- The browser no longer keeps `saras.looked`; what it was told lives as long as the page.
- [User stories](../1-user-stories.md), the specification of LookIn and ReadProcess, and the seeds say it.

## What would reverse it

Members who say *I have seen everything* and are surprised that another board still highlights: then it is said of all places at once. Or boards so many that fifty places are too few.
