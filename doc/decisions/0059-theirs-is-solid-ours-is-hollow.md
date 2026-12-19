# 0059 — Theirs is solid, ours is hollow

> **Superseded in part by [0120](0120-a-row-of-a-thread-reads-as-a-mail-app-s.md)**: a row begins with the avatar of who wrote it, the arrow of an email sent at its foot when it is ours; who wrote it and when on its first line, its first words under them; a fine line between two rows.

> **Amends [0049](0049-a-thread-is-one-card-in-a-list-and-on-a-kanban.md) and [0051](0051-the-emails-of-a-thread-are-the-rows-of-one-sheet.md)**: an email of ours stood on a sunken ground under an arrow in the accent, and *We wrote last* was a grey pill.

## Context

Three signs said "us", and none was a sign of its own. In the sheet of a thread, an email of ours stood on the sunken ground, which is nearly the colour of the page around the sheet: our rows read as holes in it. Its arrow was in the accent, which already says which conversation is open in the list beside, so it said nothing of us. And *We wrote last*, in a list and on a kanban, was a third thing: a grey pill.

A colour for "us" was drawn first (teal, violet), then the opposite, a colour for "them". Neither holds: the ten colours of a value, the accent, the AI's colour and the status colours leave no hue free, so a colour of our own would have to be taken out of the colours a value can take; and a screen that already shows the chips of the values and the step of the workflow in colour does not need one more.

## Decision

- **No colour says whose an email is.** Solid and hollow do: what they wrote is solid, what we wrote is hollow.
- **An atom, `WayMark`, draws the glyph of an email in a disc**: the envelope in a disc of ink when it was received, the arrow of an email sent in a ring when the mailbox wrote it. It stands at the head of a row of a thread and before the date of the last email in the foot of a card.
- **`ThreadState` follows**: *They wrote last* is filled with ink, the one that calls for us; *We wrote last* is an outline. A draft kept stays dashed, which is hollow too: it is ours.
- **An email of ours stands on the sheet's own ground**, as any email: every row is the same paper, and its glyph says whose it is. A row that waits (a draft, the AI's proposal, the reply being written) is ours, and hollow too.
- **The accent is left to what is current**, and the sunken ground to wells and to the navigation.

## Alternatives

- **A colour for us** (teal, or violet), built as the AI's: an ink and a ground. Rejected: it has to leave the colours a value can take, with a migration of the values that have it, and it adds a colour to rows that already carry coloured chips.
- **A colour for them, and us neutral.** Rejected for the same cost; and in a mailbox where they wrote last nearly everywhere, the colour is everywhere.
- **The arrow of ours in a disc of ink, the rest as it was.** Rejected: *We wrote last* has nothing to take from it.
- **Our emails stepping back from the edge of the sheet**, behind a hairline, alone or with solid and hollow. Tried with them, and dropped: a card of a list or of a kanban has no edge to step back from, and in the sheet the step took width from our emails and from the reply area for what the ring already says.
- **The word *Us* in a tag before our name.** Rejected: one more word on every row, in every language, beside a name that already says it.

## Consequences

- *We wrote last* now looks as *They wrote last* did: an outline. Who knew the old pills reads them anew.
- Every row of a sheet is white: only the disc and the ring tell them apart.
- In the dark scheme the disc is light and its glyph dark: solid and hollow hold in both.
- The Design System published from the repository shows the old look until it is built again.

## What would reverse it

A use where members cannot tell the ring from the disc at the size of a card's foot, or find the filled *They wrote last* too loud in a list where it is on every card: the pills would go back to an outline and a quiet ground, and the sign would be looked for elsewhere.
