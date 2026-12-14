# 0085 — An email is dated when it came into its mailbox

## Context

A board highlights what changed since a moment, and a change is an email dated after it ([0082](0082-a-board-highlights-what-changed-since-a-moment.md)). Gmail and Microsoft give saras the date each message came into the mailbox (`internalDate`, `receivedDateTime`), and saras kept that as its date. A mailbox read by its servers gave the Date header instead, which the sender's clock writes. Three cases then went wrong: an email delivered hours late was never highlighted, an email from a clock a day ahead counted as changed until the next day, and *Show* after a fetch, which chose the last 15 minutes, highlighted nothing of what the fetch brought when it was written earlier.

## Decision

**An email is dated when it came into its mailbox, by every provider, and a change is an email that came in after the moment.**

- **IMAP reads INTERNALDATE**, the date its server gives a message as it comes in, as Gmail and Microsoft already did; the Date header only when the server says nothing of it.
- **A date ahead of the clock counts no longer than when saras kept the email**: a change is `LEAST(date, created_at)` after the moment.
- **A member who fetches is told when the oldest email the fetch brought came in** (`FetchResult.oldest`), and *Show* chooses the shortest moment that goes back that far.

## Alternatives

- **The date saras received an email** (`created_at`). A mailbox is brought in fifty emails at a time, when it is connected and when it is fetched again from the top ([0061](0061-a-folder-is-read-two-ways.md)): emails written months ago would come in now and be highlighted. It needs a second rule, at most a day before, which is harder to say, and the thread's band would then follow a date its rows do not show.
- **The Date header, its edge cases patched.** Keeps a date the sender's clock writes, and leaves a late delivery unseen.

## Consequences

- The date of an email read by IMAP is the one its list orders it by and its card says, as for Gmail and Microsoft; an email kept before keeps its date until it is fetched again.
- `FetchResult` has `oldest`, told by FetchMailboxNow only. No table, no column.
- The test mailbox delivers a message at the date its header says, as a real server does when it is not late (`test/support/mailbox.ts`).

## What would reverse it

Servers that stamp every message with the date of a migration or a restore, so that a mailbox moved reads as new: the Date header, or the earlier of the two, would then serve better.
