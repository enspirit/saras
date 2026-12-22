# 0138 — A draft of mine is open as its thread opens, and a reply has the room of the pane

> **Adds to [0055](0055-a-reply-is-a-row-of-its-thread.md)**: the reply area is no longer closed until asked when a draft of the reader waits.

## Context

A draft kept for an email waited as a row of its thread, its first words, until a click resumed it in the reply area; the email it answers stayed folded unless it was the latest. The product owner, back on a thread to finish a reply begun, had to find that row and press it, then scroll the email answered back into view. Once open, the reply area was as tall as its text, from 132 px: the email answered took the pane, and what was written a strip at its bottom. A new email had just been given the height of its sheet (commit `9e7b4b0`), and a reply asked for the same.

## Decision

- **A thread whose address names no reply opens on the draft of its reader**, in the reply area, under the email it answers (at the end of the thread for the latest received), and that email is unfolded beside the others. The address then names the reply, as if it had been resumed.
- **Only the reader's own draft**, where a reply is written: in a shared mailbox a colleague's draft waits as a row, for them to take up or for the reader to resume by a click, as before.
- **A reply written on the sheet is as tall as the pane, less the last lines of the email it answers** (`--reply-context`, about five lines), and its text takes what its row leaves, down to *Send*: brought into view as it opens, the reply has the pane, the email it answers ends just above it.

## Alternatives

- **Resume the draft only when the thread is opened from its card's *We are drafting***. The same draft, two ways of opening its thread, and a card that says nothing of whose draft it is.
- **A reply in a dialog over the thread, or a full-screen editor.** The room is there, but the reply is no longer a row of its thread (0055), and the email answered is hidden where it is read now.
- **A taller editor, a fixed height.** Too tall on a laptop, too short on a large screen: the pane is the measure.
- **The whole pane to the reply, nothing of the email above.** One scroll more to read what one answers, every time.

## Consequences

- `thread-shown.ts` picks the draft when the address names no reply; nothing changes on the server, the operations or the address of a thread that names one.
- Discarding a draft closes the reply area as before: no draft waits, so nothing opens it again. Sending it, it is leaving, not a draft.
- `reading.css` makes the reading pane a container of its own size (`container-type: size`), which the row of a reply measures itself on.
- [The design](../4-design.md#62-reading-and-replying) and [US-37 and the story of a thread](../1-user-stories.md) say it.

## What would reverse it

Members who open a thread with a draft to read what came since rather than to finish it, and who close the reply area or scroll past it each time: the draft would then wait as a row again, and open on a click.
