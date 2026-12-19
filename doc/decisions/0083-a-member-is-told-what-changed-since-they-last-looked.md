# 0083 — A member is told what changed since they last looked

> **Partly superseded by [0086](0086-a-last-visit-is-of-a-board.md)**: a last visit is of each board, the process and its steps sharing one, and the server keeps it, the browser nothing. The rest stands.

> **Amended by [0112](0112-a-member-reads-an-email-and-its-mailbox-is-told.md)**: the Since control highlights nothing until a member chooses a moment, *since your last visit* being the first: a board at rest says what is unread.

## Context

A board highlights what changed since a moment the member chooses ([0082](0082-a-board-highlights-what-changed-since-a-moment.md)). The moment a member coming back wants most is the one they left at, and no span of the clock says it: away for a night or for a lunch, *the last 4 hours* is too much or too little. Nothing of saras knew when a member last looked.

## Decision

**When a member last looked is kept by the server, as a column of their membership; the board's default moment is it.**

- **LookIn** (`PUT /api/me/look`) moves `memberships.looked_at` to now and answers when it was before. A board says it when it opens, at most once every five minutes.
- **A member is coming back once they were away half an hour or more**: the moment of the boards then becomes when they last looked before, and stays it until they come back again. Under half an hour, the moment does not move: a member who opens a board after another does not lose what they were reading.
- **It is the default**, the first entry of the Since menu: *Since your last visit*, which the button says with its time. A member who chose another moment, or nothing, keeps their choice.
- **The menu says what a visit is, and the member may start one**: its foot says it ends after half an hour away, and *I have seen everything* makes the last visit now, in this browser, until the member comes back again. A member does not choose when a visit ended; they may say when they caught up.
- **A fetch that brought emails in says so with *Show***, which highlights what changed since the shortest moment that goes back to the oldest email it brought ([0085](0085-an-email-is-dated-when-it-came-into-its-mailbox.md)).

## Alternatives

- **The browser alone keeps when it was last open.** No migration, but a member on two browsers, or a new one, would start from nothing, and what a member did is the server's to know as the rest of their membership is.
- **A table of visits.** A history no screen reads; one moment is enough, and it is a fact of the membership: a member of two organisations looks into each of them apart.
- **Read and unread per email.** Weighed and left in [0082](0082-a-board-highlights-what-changed-since-a-moment.md).

## Consequences

- Migration 0032 adds `looked_at` to `memberships`, empty until the member first looks in: a server of the previous version neither reads nor writes it.
- The browser keeps the moment it was told (`saras.looked`), so that a page shown again highlights the same conversations until the member comes back.
- Nothing of a mail is kept, nor logged: a time of the member.

## What would reverse it

Members who want the moment to move with every page they open, or a moment per board: then it is the board's, and kept with it.
