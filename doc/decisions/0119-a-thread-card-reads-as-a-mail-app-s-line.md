# 0119 — A thread card reads as the line of a mail app

## Context

[Decision 0049](0049-a-thread-is-one-card-in-a-list-and-on-a-kanban.md) made a thread one card, in a list and on a kanban: its title first, beside where it stands in a pill, its last two emails as lines of dialogue, its values, then under a line when it began, when its last email was written, and how many emails it holds. It said in words what a mail app says by its layout, and in another order: a member coming from Gmail, Outlook, Apple Mail or HEY read a list of saras as something to learn. The product owner showed Gmail and HEY on a phone, and asked that the cards of a list and of a kanban be closer to what people are used to.

What those apps share: whom the conversation is with, as an avatar of its initials in a colour of its own, before it; on its first line, who wrote in it, how many emails it holds and when its last one was written, at the end of the line; then its subject; then how its last email starts, quieter; unread, its names and its subject in bold. A tap on the avatar selects it, and the avatar of one selected is a tick.

## Decision

**A thread card is laid out as the line of a mail app**, the same component in a list and on a kanban (0049 stands for that).

- **An avatar of whom it is with**, its initials in the tone of that person, the same wherever they are shown (`Avatar`, `toned`): one of the tones of the values but grey, chosen by the name. Whom it is with is who began it, or the first it went to when we did. In a list the avatar stands before the card, at its top; on a kanban, whose column is narrow, it is small, at the start of the first line, and the rest takes the whole width.
- **Its first line**: whom it is with, then who wrote its last email when that is someone else, *Maya Lindholm, Tomás Vidal*, so that the card still changes as soon as somebody answers; how many emails it holds, a figure beside the names from two on, in words where the pointer rests; at the end, when its last email was written, its time today and its day otherwise, as the apps say it, the sentence that says whether it was sent or received, and when the thread began, where the pointer rests. A thread we began that nobody answered says whom it went to, *To Michel*, as before.
- **Then its title**, on one line in a list and two on a kanban, **then how its last email starts**, quieter, as many lines.
- **Unread, its names and its title are strong** and its date in the accent, with the disc and its words at the end of the card as [decision 0112](0112-a-member-reads-an-email-and-its-mailbox-is-told.md) has them. Read, they are not.
- **Last, on a line of its own**: where it stands, the pill of 0049 in its words, then its values; at the end the shared mailbox where it is named, then what stands out of it (unread, or what changed since the moment highlighted), or for a new email what it holds.
- **To tick a conversation, its avatar is the box**: under the pointer an empty disc lies over it, ticked it is the accent with a tick, and once any is ticked every other avatar has a ring, which a tap on it ticks too.
- In a list a fine line stands between two conversations, as in the apps, and no longer the thick one of 0049: the line inside a card, above its dates, is gone, so one card no longer reads as two.

## Alternatives

- **Keep the card of 0049, and give it an avatar.** Rejected: what was unfamiliar was the order more than the missing avatar: a title before who wrote, two dates, a count in words, the email before the last.
- **The last two emails, as 0049 had them.** Rejected: no mail app shows the email before the last on its line, and it doubled the height of a card; the names of the first line still say who answered.
- **How long ago, *2 h ago*, as 0049 said a fresh date.** Rejected: every app says the time of a message of today, and its day otherwise.
- **A sign rather than the pill of where it stands, closer to an app that has none.** Not taken here: where it stands is what saras adds to a mail app, and the pill says it in words (decision 0059). It moved to the last line, under what an app shows.
- **A colour of the brand's own for avatars.** Rejected: the tones of the values are already given in light and dark, and every brand keeps them.
- **A checkbox before the card, as before.** Rejected: the apps tick by the avatar, which is also where a finger looks on a phone.

## Consequences

- 0049 is superseded in part: what it says of the parts of a card, the thick line between two of them in a list, and the avatar it rejected. One component in a list and on a kanban, and the pill of where it stands in its words, stand.
- A card is lower than it was: a list shows more conversations at once.
- When the thread began is said only where the pointer rests on its date; the email before the last is read in the thread. The server still tells it (`previous` of a thread): nothing of the specification changes.
- A person is in the same colour wherever a card shows them; two people may share one, the initials telling them apart.

## What would reverse it

Members who sort rather than read, for whom where a thread stands matters more than who wrote it: then the pill would come back to the first line. Or a kanban whose cards are too narrow for names, a count and a date on one line.
