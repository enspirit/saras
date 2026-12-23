# 0049 — A thread is one card, in a list and on a kanban

> **Superseded in part by [0119](0119-a-thread-card-reads-as-a-mail-app-s-line.md)**: a card is laid out as the line of a mail app, with an avatar of whom it is with, who wrote, how many emails and when on its first line, its title, the first words of its last email, then where it stands and its values; a fine line stands between two in a list. One component in a list and on a kanban, and the pill of where it stands, stand. **And by [0150](0150-a-card-names-its-mailbox-where-the-member-sees-several.md)**: a card names its mailbox, shared or the member's own, wherever its board may show several.

## Context

A list showed a thread as a row of three lines and a kanban as a card of its own, two components that said nearly the same thing in two ways. Neither said when the conversation began, nor who wrote its last email; the number of its emails and a draft kept were badges among the values of its attributes; and whose the last email was hung on a small arrow before the text ([0048](0048-a-list-is-ordered-by-when-somebody-else-last-wrote.md)). A member reading a list could not tell, without opening a thread, who was waiting for whom.

## Decision

- **One component, `ThreadCard`, shows a thread wherever it is listed**: the boxes, a board as a list, the columns of a board as a kanban, and what a board's conditions keep, in its form. A kanban raises it on its column and lets it be dragged; nothing else differs.
- **Where the thread stands between them and us is said in words**, in a pill beside who the conversation is with: an atom, `ThreadState`, of four values. *They wrote last*, an outline: the one that calls for us. *We wrote last*, quiet on a sunken ground. *We are drafting*, dashed: a member kept a draft of a reply. *The AI wrote a draft*, dashed in the AI's colour: a proposal is kept for the newest email received, nobody took it up, and they still wait for us. A member's draft comes before the AI's, and both before who wrote last. No state wears the accent, which is the conversation that is open; none has an icon, the words being the state.
- **Then, each in a place of its own:** its title; the first words of its last email (it was a line of dialogue at first, who wrote it then its first words: the state already says whose it is, and the card is lighter without the name); its values; and, under a line, to the left when it began and when its last email was written, after an envelope when it was received and the arrow of an email sent when it was ours; to the right how many emails it holds. A conversation of one email says that email's date alone.
- **In a list, a thick line stands between two conversations**, twice the line inside a card and darker, with more room on either side. The line inside a card, above its dates, is as fine as a line between two rows was: with that one alone between them, a card read as two rows, and two cards as one. A band of the page's ground between two cards was tried first, and the product owner chose the line.
- **A shared mailbox is named only where it tells conversations apart**: when the member sees several shared mailboxes. Then its short name stands before the count.
- **A thread tells what the card shows** (`ListThreads`, `ReadThreadsOfBoard`, `TryBoardFilter`): `started`, the date of its first email; `lastFromName`, `lastFromAddr`, `lastDate`, of its newest; and `proposed`, whether the AI wrote a proposal for the newest it received. Its `date` is still when somebody else last wrote, and still orders the list.

## Alternatives

- **Keep a row for the list and a card for the kanban, and add the same facts to both.** Rejected: two things to keep saying the same, and a member moving a board from one mode to the other would learn to read it twice.
- **The last email in a block of its own, to the left when it is theirs, to the right and tinted when it is ours, with a dashed *Draft* pill among the values.** Built first, and rejected by the product owner: whose turn it is was read from where a block stood and from its tint, and a draft from another place again. One pill of words says all three.
- **The accent for *We wrote last*.** Rejected: it already says which conversation is open; two meanings for one colour in one list.
- **An icon in the pill.** Rejected: the words are enough, and four icons would be four more things to learn.
- **Name the shared mailbox on every card.** Rejected: where a member sees one shared mailbox, it says the same on every card.
- **Show the date that orders the list, as before.** Rejected: it is the date of the last email when that one is somebody else's, which the card says; when ours is the last, the card would carry three dates.
- **An avatar for who the conversation is with.** Rejected: a column of a kanban is narrow, and the name is what is read.
- **A summary of the last email written by the AI.** Not taken here: it would send every email listed to the model. The first words of the email are what is shown.

## Consequences

- A card is about twice as tall as the row it replaces: a list shows half as many conversations at once.
- When the last email is ours, no date on the card is the one the list is ordered by: the thread stands where the last email of somebody else put it, which is read in the thread.
- Who the conversation is with is who began it: in a conversation a colleague began from a connected address, it is that colleague.
- *The AI wrote a draft* is said only where the organisation has its proposals written (at fetch, or asked for by a member): elsewhere a thread to answer says *They wrote last*.
- *We* is the organisation: the card does not say which member kept the draft, which is read in the thread.
- `EmailListItem` and `KanbanCard` are gone, with their sheets.

## What would reverse it

A list that must show many more conversations at once than it can with a card this tall: then a dense line would come back for the list, and the card would stay on the kanban. Or states that words cannot hold in a pill, in a language the interface is translated to: then the pill would give way to a sign, with its words where the pointer rests.
