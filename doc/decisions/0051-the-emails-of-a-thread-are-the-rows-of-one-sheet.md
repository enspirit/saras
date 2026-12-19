# 0051 — The emails of a thread are the rows of one sheet


> **Superseded in part by [0120](0120-a-row-of-a-thread-reads-as-a-mail-app-s.md)**: a row begins with the avatar of who wrote it, the arrow of an email sent at its foot when it is ours; who wrote it and when on its first line, its first words under them; a fine line between two rows.
> **Partly superseded by [0055](0055-a-reply-is-a-row-of-its-thread.md)**: the reply area is closed until asked, and opens as a row under the email it answers; no notice says which email is answered, and a thread opened does not put the member in an editor.

## Context

A thread was read as its emails, each a box of its own. Folded, a box was a row: when, who, what it starts with. Unfolded, the row gave way to a head of another shape: a circle of initials, the name beside it, the date under the name. So the name moved when an email was opened. The circle said nothing the name did not. An email of ours was tinted, body included, and an email written as HTML stood in a frame 240 pixels tall whatever it said: a reply of one line had a body of ten, with the tint around it. The reply area answered the latest email received, and nothing let a member answer another.

## Decision

- **One sheet holds the emails of a thread**, `ThreadMessages`, in the order they were written, with no room between two: a thick line stands there, the one that stands between two conversations of a list ([0049](0049-a-thread-is-one-card-in-a-list-and-on-a-kanban.md)).
- **An email is a row of it, `ThreadMessage`, in the order of a thread card**: a glyph, who wrote it, what it starts with, and the date at the right. The glyph is an envelope when the email was received and the arrow of an email sent when the mailbox wrote it: it stands where the circle stood, and gives the name a place that does not change.
- **Unfolded, nothing moves.** The address takes the place of the first words, a second line says to whom, the date is said whole, and the email follows under the name: its files, then what it says.
- **An email of ours steps back**: its row on a sunken ground, its arrow in the accent. Its body is on the sheet's ground, as any email's.
- **One thing can be done with an email, at the right of its row, before the chevron**: an icon while the row is folded, the icon and its word once unfolded. Where a reply is written, it is **Reply**, on each email received: the reply area answers that email then, says so above what is written, and offers the way back to the latest. The address says which email is answered (`reply=`), as it says which are unfolded. The button of the email answered is pressed.
- **Where the reply area is shown, the member is in its editor**, in a list and over a kanban alike: a thread is opened to answer it, and Reply is clicked to write. Not where a finger points: there the focus raises a keyboard over the email before it was read.
- **The same place is ready for another action where a thread is sorted and no reply is written.** The style guide shows it with *Ignore sender*. No page offers it yet: what ignoring a sender does is not decided.
- **An email as it was written is in a frame as tall as what its text says.** The frame is closed: the interface reads nothing of the document in it, its height included. So the height is counted from the text of the email, which the interface has: its lines, wrapped, without the history it ends with. Taller than a share of the screen, it stops there, and scrolls by itself.

## Alternatives

- **Keep a box for each email, and only fix the row** (the row of today opened in place; or who first and the date at the right). Shown, and not chosen by the product owner: the boxes and the room between them add nothing to the thick line.
- **Two sides, theirs to the left and ours to the right, tinted.** Shown, and not chosen: an email loses width to say what an icon says.
- **The dates as a rail at the left, and the word *Sent* on an email of ours, without colour.** Shown; its sheet was kept, its row was not: who wrote comes first on a thread card, and should here.
- **Let the interface measure the frame**, by giving the document the origin of the interface. Rejected: that document is whatever somebody sent us. It is shown in a frame that can read nothing of the interface and that the interface cannot read, and a few lines saved are not worth opening that.
- **Reply on an email of ours**, to follow up on it. Not taken: a reply is the reply to an email received (`SendReply`), and following up on what we wrote is another operation.
- **One chevron button, and the row beside it a plain line.** Rejected: the whole row is what a member aims at. The row is the button a keyboard and a screen reader meet; the chevron repeats it for the pointer only.

## Consequences

- The height of a frame is an estimate. An email laid out with tables or large type is taller than its text says, and scrolls in its frame; before, every email taller than 240 pixels did.
- An email quoted at the end of another is reached by scrolling the frame: its two first lines show under what is said.
- In the dark scheme, the sunken ground of an email of ours is close to the sheet's: the arrow says it there.
- A draft kept for an email that is not the one answered still shows under that email ([0045](0045-a-draft-waits-in-saras.md)); answering that email again opens the reply area on it.
- With the member in the editor, the `/` that reaches the search field from anywhere but a field no longer does while a thread to answer is open.
- `Avatar` no longer stands in a thread: it remains for a person, a remark and the member signed in.

## What would reverse it

Threads that must be read with several emails open and compared side by side: then a box each, which can be moved apart, would come back. Or a way to know the height of an email as written without reading its document, which would replace the estimate.
