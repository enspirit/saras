# 0104 — A case of the mailbox may wait hours, and Gmail is asked one Message-ID at a time

> **Its Gmail part is superseded by [0111](0111-gmail-is-asked-by-the-numbers-of-its-messages.md).**

> **Adds to [0100](0100-the-mailbox-follows-where-a-thread-stands.md)** a second unit for the delay of a case, and **changes how a Gmail mailbox finds** the messages of a thread it is told of ([0098](0098-a-mailbox-rule-is-a-line-on-a-move.md)).

## Context

The product owner wrote *Marked read when a conversation stands in In our camp, In their camp, Solved or Archived*, with no delay, on a Gmail mailbox in production. A single email was marked read in Gmail; the emails of a conversation of several were not.

A case with no delay holds as soon as the thread stands where it names, once the time of Undo has passed: `wantedBy` counts no delay as zero, and the operations suite and the integration tests hold it, for a thread of one email and for one an answer joined. What a thread of several emails does differently, and a single one does not, is how Gmail was asked for its messages: their Message-IDs in one search, `{rfc822msgid:a rfc822msgid:b}`. IMAP asks one `SEARCH` of the header, which every server answers whole; Graph asks one filter per Message-ID. Gmail's search was trusted to answer several at once, and was seen elsewhere to refuse such a group outright, with a 400, as soon as one of its terms is empty. No stack talks to Google, and no log of production was read: this is the likely cause, not an observed one.

The product owner also wants a delay shorter than a day: *marked read four hours after it is in their camp*.

## Decision

**Gmail is asked for each Message-ID of a thread in a list of its own**, as Graph is, and the messages found are changed in one call, as before. A Message-ID that says nothing once its angle brackets are taken off is not asked for.

**A case says its delay in days or in hours**, not both: `afterHours`, a whole number from 1 to 168, a week. A day is 24 hours, for when a delay passes (`delaysPassed`) as for whether a case holds (`wantedBy`), so that the two never disagree across a change of the clock. A line on a stay says days only. The dialog writes the number beside its unit, days unless the case says hours; the page says *for at least 4 hours*.

## Alternatives

- **Change the whole Gmail conversation** (`threads/modify`). Rejected: a message that arrived in Gmail after saras read the thread would be marked read or archived without anybody having seen it; saras says a change of the emails it holds, and of no other.
- **Use the numbers Gmail gave the messages** (`provider_id`) without searching. Rejected for now: a number of a message the mailbox no longer holds fails the whole call, where a search passes it.
- **One delay in hours only**, a day written as 24. Rejected: the dialog would show *48 hours* for what was written as *2 days*; the member's own words are kept.
- **Hours for a stay too.** Not asked for; a stay that moves a thread every few hours is no rule anybody wrote. One more unit there is the same column.

## Consequences

- `sorting_lines.after_hours` (migration `0043-a-case-may-wait-hours`), in the key of a line: two cases that differ by their hours are two. A server of the previous version reads a case of hours as one of no delay, and writes no line until the upgrade is over, since the key changes under it.
- The specification of `WriteSortingLine` says `afterHours`, with its counterexamples; `ListSortingLines` tells it; `ApplyMailboxRules` counts it.
- A Gmail mailbox is asked one list more per email of a thread it is told of: a few units of its quota, a thread holding few.

## What would reverse it

A Gmail mailbox whose conversations are still not marked read with this: the cause is elsewhere, and the log line `mailbox-rules.done` or `mailbox-rules.failed` of that mailbox says where to look.
