# 0111 — Gmail is asked by the numbers of its messages, and an email kept while its thread is told is told after

> **Supersedes the Gmail part of [0104](0104-a-case-may-wait-hours.md)**: a Gmail mailbox no longer searches for the messages of a thread by their Message-ID. **Adds to [0100](0100-the-mailbox-follows-where-a-thread-stands.md)** what a thread notes when it changes while it is told.

## Context

After 0104, the product owner still finds emails in Gmail that are never marked read, under *Marked read when it stands in any step but To sort*. No log of production was read, and no stack talks to Google: what follows is read from the code.

Three ways leave an email unread:

- **saras never fetched it.** The Gmail reader lists the folder watched without what the member sent (`-from:me`), so an email from their own address to themselves, which a tool like Odoo sends, is never fetched; in a Gmail conversation, it keeps the conversation unread. That is a matter of fetching, handled apart.
- **saras holds it, and Gmail's search does not find it.** The messages of a thread were found by `rfc822msgid:`, and an email without a Message-ID was never asked of at all. Gmail keeps the number it gave a message whatever labels it gets, and saras keeps every email of a Gmail mailbox by that number: searching was never needed.
- **An email joins a thread while the thread is told.** A thread read for telling, then a fetch that keeps a reply, then the thread noted as told as of when it was read: the reply's time is before that, so it did not count as one that joined since, and it was never marked read.

## Decision

**A Gmail mailbox is asked by the numbers of the messages**, each with one light call (`format=minimal`) that says whether it is still there, then changed in one call, as before. A message gone answers 404 and is passed. An email without a Message-ID is changed as the others. IMAP and Microsoft Graph still find a message by its Message-ID, since they number a message anew when it moves.

**A thread that changed while it was told keeps the time it was told before** (`told_at`): what joined it meanwhile still counts as joined since, and is told what its thread is at the next look.

## Alternatives

- **Search by Message-ID, and by number where it finds nothing.** Rejected: two ways where one does, and the one kept is the one Gmail guarantees.
- **Note on each email whether its mailbox was told.** Rejected: a column on every email, where the thread's own time suffices. What it costs: an email already told may be told again once, which changes nothing in the mailbox, but for one a member moved back by hand in those seconds.

## Consequences

- `MailboxChange` carries `providerIds` beside `messageIds`; only the Gmail writer reads them.
- A Gmail change costs one light call per email of the thread, as the search per Message-ID of 0104 did.
- No migration.

## What would reverse it

A Gmail mailbox whose emails saras holds are still not marked read: the log lines `mailbox-rules.done` and `mailbox-rules.failed` of that mailbox say whether Gmail was asked, and what it answered.
