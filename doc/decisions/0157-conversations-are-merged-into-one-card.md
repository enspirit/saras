# 0157 — Conversations are merged into one card

> **Adds to [0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)** the way it foresaw: *a member joins two threads by hand*.

## Context

A thread is what the mailbox says is one conversation. People do not write so: a client answers in a new email, a colleague starts another conversation about the same order, and a board shows two cards for one thing to do. The product owner asked to merge two threads as only one card.

## Decision

**A member merges conversations into the one of an email (`MergeThreads`): their emails join its thread, which is one card. `SeparateThread` gives each its own card again.**

- **The emails move, the threads stay.** Each email of a conversation merged is in the thread that took it (`emails.thread_ref`) and says which it came with (`emails.merged_from`). The thread it leaves is kept as it stood, with no email, and says which took it (`threads.merged_into`). All that reads a thread by its emails, a list, a kanban, a search, a count, a rule, sees one thread and needed no change.
- **The card stays the one it was**: its step, its title, its values, and the email it began with, by which it is named and which the rules read, though a conversation merged is older. For an attribute it has no value of, the first conversation merged that has one gives it, with the rule that gave it that ([0156](0156-a-conversation-says-which-rule-sorted-it.md)).
- **What arrives later follows.** An email that answers a conversation merged, or that its host puts in it, joins the card and remembers which conversation it is of. A trigger does it, under a lock that a merge and an email that arrives both take, so that neither misses the other, whichever version of the server writes the email.
- **Separated, each conversation is what it was**: its emails, those that came since too, its step and its values. The values it gave the card leave with it, but those a member changed since. All are separated at once, whichever was merged first.
- **One level.** A card that had taken others is taken with them: all are merged into the last one, as equals.
- **One mailbox.** Who may read a mailbox is not who may read another, and a mailbox is told what its own threads are ([0100](0100-the-mailbox-follows-where-a-thread-stands.md)). Conversations of two are refused.
- **Not while a reply is leaving** in one of them ([0060](0060-a-reply-sent-waits-seven-seconds-and-can-be-taken-back.md)): the card may stand where nobody replies, and the reply would be a draft again, with nothing on the card to say so. Refused, as other changes to what is leaving are.
- **Nobody outside knows.** A reply answers one email, as ever, to its people and with its references. The mailbox is only told, as after any move, what the emails are where the card stands: archived with it, put back when they leave it. Separated before the mailbox was told of the card, each is again what the mailbox knew of it: an email a member archived by hand stays where they put it.

## Alternatives

- **Generalise the attributes**: a value *same matter* that groups cards. Rejected: two cards remain, each to move, and an attribute is a list an administrator declares.
- **A card above the threads**, a table of cards that hold threads. Rejected: where a conversation stands, its values, its title are the thread's, and every list, count, board and rule reads them there. It would be a second model of the thread, for the few that are merged.
- **Delete the threads merged.** Rejected: an answer finds its conversation by the key of its thread, and would start it again; and nothing could be separated.
- **Link two cards.** Rejected: it is not one card.
- **Merge across mailboxes.** Rejected for now, as above. It would need to say who sees the card, and which mailbox is told what.
- **Merge by dropping a card on another**, on a kanban. Not done: a drop moves a card to a column, and a merge by accident is worse than a menu.

## Consequences

- Migration `0058-threads-may-be-merged`: the three columns, `threads.merged_gave` (the attributes a conversation gave a value for), and the trigger. A server of the version before keeps working, and counts in its menu the threads merged too, until the upgrade is over. `0059-a-card-remembers-what-was-told-of-it-alone` adds `threads.told_alone`.
- A fetch keeps a batch, and a member merges, one at a time in a mailbox: each would otherwise hold threads the other waits for. What the database still takes back so, the runner of the operations runs again, once.
- The specification: `MergeThreads` and `SeparateThread` in `sorting`, `merged` in `EmailSummary`, and a Background, `test/merged`.
- What reads the threads without their emails leaves out those merged: the counts of the menu (`countThreads`). The address of one merged opens the card.
- What sweeps a thread: a card whose emails its mailbox put in the bin is forgotten with all it took ([0132](0132-what-a-rule-deletes-saras-forgets.md)); so are those of a mailbox disconnected and of an organisation deleted. Retention erases emails, and a reset has every thread to sort, those merged too. The demo and the other seeds hold none.
- A case of the mailbox speaks of the whole card: one that archives or deletes does so of the emails of every conversation merged into it.

## What would reverse it

Members who merge across mailboxes by forwarding to themselves: then a card needs to be above the threads. Or cards merged that are separated again as a matter of course: then a link between two cards was what was asked.
