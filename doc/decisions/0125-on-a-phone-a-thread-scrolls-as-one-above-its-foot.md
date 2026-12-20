# 0125 — On a phone, a thread scrolls as one above its foot

> **Amends [0051](0051-the-emails-of-a-thread-are-the-rows-of-one-sheet.md)** on a phone: the email last unfolded no longer takes the height the sheet leaves free there.

## Context

The product owner, reading a thread on a phone, did not see *Reply*. A scroll moved the text of the email first, not the thread: the email, as written, is a frame, and the last one unfolded took the height left down to the bottom of the screen, its page scrolling inside it. At the end of its text the scroll stopped, and went on with the thread only when pushed again, which at last showed *Reply*, at the foot of the sheet. Meanwhile the bar of the steps held the bottom of the screen, though a thread open has its arrow back to the board, and the step it stands in at the top right.

Nothing of the page in the frame can be read, its height included: it runs nothing and comes from no origin of ours, which is a promise of privacy, not a setting. Its height is guessed from the lines its text says, and the guess counted 90 characters a line, a wide screen's.

## Decision

- **On a phone, a thread scrolls as one.** No email takes the height left; each email as written is as tall as its text says, with no cap, guessed at the width of the phone, a character counted wider than it is, and three lines more for what its text does not say of its page: rather a little room under it than a frame that scrolls.
- **While a thread is open, the bar of the steps gives its place to the foot of the thread**, drawn as the bar is and at the same place: *Reply*, *Reply all* where the email went to others, *Forward* of the email *Reply* answers, and, for a thread to sort, what puts it away. It stays at the bottom of the screen while the thread scrolls; where no reply is written (a draft waits, a reply is being written or leaving), there is no foot, and no bar.

## Alternatives

- **Read the height of the page from the frame.** Rejected: it would take a script in the page, or the page being of our origin, both of which the frame refuses on purpose.
- **Show the text of an email on a phone, the page as written a tap away.** Rejected: the email would no longer look as it was written, which the reader expects first.
- **Keep the bar of the steps, and the foot at the end of the sheet.** Rejected: that is what hid *Reply*; the steps are a tap away by the arrow, and the step of the thread is moved from its top.

## Consequences

- An email whose page says much more than its text (a newsletter of images, say) may still scroll inside its frame on a phone; one that says less leaves a few lines of room under it.
- *Forward* is on the foot on a phone, besides the menu of each email ([decision 0120](0120-a-row-of-a-thread-reads-as-a-mail-app-s.md)).
- Nothing of the server, the specification or the schema changes; a wide screen is as it was.

## What would reverse it

Frames still scrolling inside the thread on the phones of members, often: the guess would have to come from the page as written, which the server would then say with the email.
