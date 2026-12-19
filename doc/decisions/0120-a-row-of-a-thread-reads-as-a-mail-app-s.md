# 0120 — A row of a thread reads as a mail app's, its avatar first

## Context

[Decision 0119](0119-a-thread-card-reads-as-a-mail-app-s-line.md) laid a thread card out as the line of a mail app, with the avatar of whom the thread is with. Opened, the thread still read as [0051](0051-the-emails-of-a-thread-are-the-rows-of-one-sheet.md) and [0059](0059-theirs-is-solid-ours-is-hollow.md) drew it: each email a row, an envelope in a disc of ink when it was received or the arrow of an email sent in a ring, who wrote it and its first words on one line, the date under them on a phone, a thick line between two rows. The product owner, looking at a thread on a phone beside the new cards, asked that it fit them.

## Decision

**A row of a thread is laid out as a mail app lays out an email of a conversation**, after its card:

- **The avatar of who wrote it**, in their tone, as on a card, at the top of the row. An email the mailbox sent keeps the arrow of 0059, small, in a ring at the foot of the avatar: whose an email is is still said by solid and hollow, and an email of theirs has no mark beside its avatar. A row that is no email yet, a reply waiting, being written or leaving, or the AI's proposal, keeps its glyph in the place of an avatar.
- **Who wrote it on the first line, with when at its end**, on a phone as on a wide screen; **under it its first words**, quieter, or once unfolded to whom it went. Unfolded, the address follows the name, where the sheet is wide. Unread, its first words are strong, as 0112 has it, and its date in the accent, as on a card.
- **A fine line between two rows**, as between two cards of a list.
- **On a phone, what is done with an email is in its menu**: Reply and Forward are the first choices of the ⋯ of an email unfolded, the only button after its date, and a folded row offers nothing, without a chevron (a tap unfolds it): every date stands at the end of its row. A wider screen keeps Reply and Forward as buttons.
- **The number of emails on a card is in parentheses**, *Thibault Roche (7)*, as the apps write it beside a name or a subject.
- The email unfolded begins under the name, which now stands after the width of an avatar.

## Alternatives

- **Keep the glyph of 0059 for every email.** Rejected: the card shows who the thread is with by an avatar, and the same person would be an envelope once it is opened.
- **Drop the arrow of an email sent, as the apps do.** Rejected: whose an email is is what saras says beyond a mail app (0059, [0080](0080-an-email-has-a-side-and-a-way-tells-ours-from-theirs.md)); at the foot of the avatar it costs no width.

## Consequences

- 0051 and 0059 are superseded in part: what begins a row, the one line of who and first words, the date under them on a phone, and the thick line between rows. The `WayMark` atom stays, at the foot of the avatar of ours and as the glyph of a reply.
- The sheet's emails begin a little further right, after the width of an avatar rather than of a glyph.

## What would reverse it

Members who cannot tell, at that size, the ring at the foot of an avatar from no ring: whose an email is would then come back to a mark of its own, before the name.
