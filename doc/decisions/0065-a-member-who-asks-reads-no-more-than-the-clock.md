# 0065 — A member who asks for a fetch reads no more than the clock does, and from the top is asked for by name

> **Amends [0061](0061-a-folder-is-read-two-ways.md)**: asked by a member (FetchMailboxNow), the folders of a mailbox were read backward from their top again. They no longer are: a member's fetch reads what the software's reads, what entered the folders since their mark first. Reading from the top is an operation of its own, FetchMailboxFromTheTop, on the page of a mailbox.

## Context

Decision 0061 gave the reading backward three reasons to start again from the top, and one of them was a member asking: *whoever moved an email and does not see it has one thing to press*.

The one thing to press is the fetch button at the top of every board, the most pressed button of the interface: it is how a member says "anything new?". The logs ([0062](0062-the-log-says-what-the-server-does-as-events.md)) showed what each press did: for every mailbox the member may use, the whole window of both folders listed again, the watched one and the one of what was sent, and the database asked which of those identifiers it keeps. A press that brings nothing cost, per mailbox, what a mailbox costs the clock once a day. It grows with the members, with their mailboxes and with the days each looks back, and at Google it is spent from the quota of the mailbox.

And what it bought is little. Over IMAP an email that enters the folder late gets a UID above the mark: reading forward sees it. A mailbox that fetches only what is unread is read from its top at every fetch, asked or not. What is left is an email that enters a folder at Google or Microsoft more than four hours late with its old date, which the restart of the hour, or of the day once the host is proven, brings.

## Decision

**A fetch asked by a member reads what the software's fetch reads, and nothing more: what entered each folder since its mark, the oldest first; then what is left behind, where something is; and the folder from its top only where any fetch would, the day or the hour having passed.**

- **Asking starts no reading backward.** `startsAgain` no longer knows who asked (`src/domain/mailboxes/computations/reading.ts`).
- **What a member keeps of asking is not to wait.** The minute saras leaves between two fetches of a mailbox of which emails are left to come does not hold a member; a host that said stop does, and the member is told until when ([0061](0061-a-folder-is-read-two-ways.md), unchanged).
- **A mailbox nothing is known of is read from its top, by whoever fetches it first**, a member included: that is connecting, not asking.
- **From the top is asked for by name, where a mailbox is set up.** A new operation, **FetchMailboxFromTheTop** (`POST /api/mailboxes/:id/fetch-from-the-top`), for who manages the mailbox: both folders are read backward from their top again, as a member's fetch did. Its button, *Fetch everything again*, is on the page of the mailbox, under what is fetched of it, and says when it is worth pressing: an email moved or filed late into the folder watched that does not show up; a reply sent from a mail program that is missing from its conversation; a fetch that said its host did not hand over some emails. And that saras does it on its own, once a day at least.
- **It waits for a fetch under way, and does not share it**: the one under way may be reading forward only.

A press where nothing arrived is now, per mailbox, what 0061 says of any fetch: over IMAP one connection and two searches answered with nothing; at Google two lists; at Microsoft two pages of nothing.

## Alternatives

- **No way to ask for the top at all** (the first writing of this record): what a mark cannot see is the software's to bring, on its day. Rejected by the product owner: whoever knows that an email is missing should not have to wait an hour or a day for it.
- **A second button beside the first, on every board.** Rejected: a member cannot know which of the two they need without being told, and a board has no room to tell. The page of a mailbox has.
- **From the top for every member who may use the mailbox.** Not taken: the page of a mailbox is its manager's, and what costs a host most is asked by the fewest.
- **A member's fetch that reads forward only, and leaves even a restart that is due, or what is left behind, to the clock.** Rejected: a fetch would have two shapes; where the server fetches nothing on its own (`SYNC_INTERVAL_MINUTES` is 0) a member is who brings what is left behind; and a restart that is due costs the same whoever's fetch finds it.
- **Hold a member to a pause between two presses.** Not needed: a press now costs two lists, and whoever asks while a fetch of the mailbox is under way shares that one.

## Consequences

- An email moved late, with its old date, into the watched folder of a mailbox at Google or Microsoft is brought within the hour, and within the day once the host is proven, or when who manages the mailbox asks from the top, where it was brought at the next press. The protocol of [`HACKING.md`](../../HACKING.md#a-mail-host-held-to-what-a-fetch-assumes-of-it) says so.
- Gap G2 of [fetching a mailbox](../6-fetching.md#gaps) is gone: FetchMailboxNow restarts no folder, and FetchMailboxFromTheTop says that it restarts both.
- The line `folder.restarted` of the log is now the software's doing, a day or an hour that passed or what is wanted of the Sent folder that changed, or a manager's who asked for it by name.

## What would reverse it

Members who move emails into the watched folder of a mailbox at Google or Microsoft as a way of working, and who do not manage it: then from the top is for whoever may use the mailbox. Or a button nobody presses, once the hosts are proven: then it goes.
