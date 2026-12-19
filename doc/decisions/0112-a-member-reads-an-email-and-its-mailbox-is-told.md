# 0112 — A member reads an email, and its mailbox is told

> **Amends [0100](0100-the-mailbox-follows-where-a-thread-stands.md)**: *Marked read when* is no longer one of the settings of what becomes of the emails in their mailbox. *Archived when* and *Deleted when* stay as they are.

## Context

Since 0100, an organisation said when the emails of a conversation were marked read in their mailbox, by cases: *marked read once out of To sort*, *marked read when it stands in their camp for 4 hours*. It was the one effect that answered nothing of where a conversation stands. Read is what a person did, not a state of the conversation: an email answered in To sort and then solved was left unread in Gmail ([0111](0111-gmail-is-asked-by-the-numbers-of-its-messages.md)), a reply that joined after the thread was told had to be told again, and a member who wanted to come back to a conversation had no way to say so. saras itself had no notion of read: a member could not tell, in a list, what nobody had opened.

The product owner asked to drop the rule, and to have what every mail client has: an email is read or unread, a conversation is unread while one of its emails is, and the mailbox is marked read when a member actually reads.

## Decision

**An email is read or unread, for everyone who may use its mailbox, as the mailbox flags it; a member reading it marks it read, in saras and in the mailbox, in the same request.**

- **`emails.read`**, a column of the email. A fetch takes it from the mailbox (IMAP `\Seen`, Gmail's `UNREAD` label, Outlook's `isRead`): an email read in a mail client before it is fetched arrives read. What the mailbox sent is read, and stays so.
- **A conversation is unread while one of its emails is.** A card says how many of its emails are, in the place of its count, *unread* or *2 unread of 7*, behind the disc of the accent: it is what a card says with nothing highlighted, which is what a board shows until a member chooses a moment. Once a moment is highlighted the card says what changed since in that place, and nothing of what is unread: the same blue disc does not say two things on one card. Unread is no choice of the Since control, and fades nothing. The row of a folded email says it by its first words, bolder.
- **What is unfolded is read, once the conversation stayed open a second.** An email left folded stays unread; unfolding it later reads it the same way. A conversation opened and left at once reads nothing.
- **Mark as unread**, after the buttons that move a conversation, marks its newest email received unread, and closes the conversation: opening it again is reading it.
- **One operation, `MarkEmailsRead`**: the emails named, a few hundred at most, every one of which the member may see, and whether they are read. It marks them in a transaction, then tells each mailbox once, without holding one (`within_call`), wherever saras may have put them: the folder watched, or the one it archives in. A mailbox saras may not change (Gmail without `gmail.modify`) is not told; one that fails is logged by numbers, and what saras says stays. Nothing is asked again.
- **No case marks read.** `rules.invalidEffect` refuses `read`, and the cases written are forgotten by the migration. ApplyMailboxRules archives, puts back and deletes, and never marks read or unread.

## Alternatives

- **Generalise the case of 0100**, which is what was there: read as an effect of the state of a conversation. Rejected: read is not a state of the conversation but what a person did with an email, which no case can see, and a case cannot make an email unread again.
- **Generalise *since your last visit* ([0106](0106-a-member-has-one-last-visit-and-one-since-control.md))**, which says what changed for a member since a moment. Rejected: it is a member's own and a moment's, where read is an email's and the mailbox's. Both stay: one says what is new since I looked, the other what nobody has read.
- **A disc before the title of an unread conversation, beside what changed since a moment.** It was the first look: two blue discs on one card, one for unread and one for new, said two things the eye could not tell apart.
- **Unread as a choice of the Since control, its default.** Released once: the button said *Unread*, the menu began with *Unread emails*, and what was read was faded. The product owner took it back the day after: unread is not something one chooses to look at but what a board says at rest, and a board at rest fades nothing. The default of the control is then nothing, where [0083](0083-a-member-is-told-what-changed-since-they-last-looked.md) made it *since your last visit*.
- **Read per member.** Each member would see their own read and unread, as in a shared mailbox of some clients. Rejected: the mailbox has one flag, which saras mirrors; a team shares a mailbox to share its work.
- **Tell the mailbox later, on the clock, as the cases are.** Rejected: the product owner asked that it be done as the member reads, and a member who reads in saras then opens their mail client expects it read there. A column more (`read_told`) would let a failure be asked again; it is not built until a failure is seen.
- **Read a whole conversation when it is opened.** Rejected by the product owner: what is left folded was not read.
- **Keep reading the flags of the mailbox after the fetch**, so that an email read in a mail client becomes read in saras. Not built: saras says a change, and does not read the mailbox to make it so (0100).

## Consequences

- Migration `0046-a-member-reads-an-email`: `emails.read`, true for what was kept before, so that nothing that was there looks new, and for what a server of the previous version keeps, which says nothing of it; the cases that mark read are deleted; the view `emails_standing` is made again, with the column. The constraint on `sorting_lines.effect` and `threads.told_read` stay, for a server of the previous version, which may still write a case that marks read until the upgrade is over: this one reads none.
- The specification: `MarkEmailsRead` in `emails`, `read` on `EmailSummary` and `ThreadSummary`; `WriteSortingLine` refuses `read`; ApplyMailboxRules says nothing of read.
- `MailProvider.mark` for IMAP, Gmail and Microsoft Graph; `MailboxChange` asks nothing of read.
- What sweeps an email sweeps its read: its retention, its mailbox, its organisation. The demo and the seeds say nothing of it: what a seed keeps is read, and the demo's mailbox is fetched as it is.
- The page of the rules shows two settings, *Archived when* and *Deleted when*, and its introduction says that an email read in saras is marked read in the mailbox.

## What would reverse it

Members who want an email read without unfolding it, or who expect saras to see what they read in their mail client after it was fetched: then saras reads the flags of the mailbox again at each fetch. Or a mailbox that fails often enough that what is read in saras and unread there differ: then what the mailbox was told is kept, and asked again.
