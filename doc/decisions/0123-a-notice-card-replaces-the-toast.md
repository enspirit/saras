# 0123 — A notice card replaces the toast

## Context

A page said what was just done through a toast: one dark block at the top of the screen, clear of the reply area, with at most one underlined word, *Undo* or *Show*, gone after a few seconds (eight when it offered something). When it came to offer *Always* after a thread to sort was put away ([0122](0122-always-is-offered-once-a-thread-to-sort-is-put-away.md)), the product owner did not like it there, on a phone least of all, nor much on a wide screen before: it covered the title, left before it was read, and its word was small under a finger. He asked for a widget that says something, offers one thing and can be closed: discreet and present at once; then that every use of the toast go to it.

Three were drawn over the real screens, on a phone and a wide screen: a bar docked above the bar of the boxes, a tinted line under the head, and a floating card. He chose the card, at the bottom right of a wide screen.

## Decision

**There is one notice, a small card at the foot of the page; the toast is gone.**

- **The card** (`createNoticeCard`, a molecule): a glyph, what was done in strong words, what it was done to, quieter and cut at the end of its line, a × that closes it, and under them, at the end, a small button for the one thing it offers. Light, on the surface of the page, with the shadow of a dialog. A check says something done; an error shows the glyph of an alert, on a card edged in the colour of danger; a page may give another glyph.
- **Where**: across a phone, above the bar of the boxes; in the corner at the bottom right of a wide screen, 380 pixels at most, never over the menu. Where there is no frame, signing in, at the foot of the screen; once signed in, what it said of a refused password is gone.
- **One at a time**: the next replaces it. Kept by the frame across screens, as the toast was: what follows a move is read on the next thread.
- **How long it stays follows what it offers.** A message that offers nothing and says no error leaves after four seconds: it is read in passing. An error stays until it is closed. What it offers keeps it until it is closed or replaced, *Always archive…*, *Show* after a fetch; except **Undo**, which leaves with the time a move may be taken back (`UNDO_SECONDS`): the server tells the mailbox once that time has passed.
- Every message the toast said goes to the card with the same words (`notify`, which takes what `toast` took). The toast's module, its sheet and the tokens only it used (`--color-overlay-bg`, `--color-overlay-text`, `--shadow-overlay`) are removed.

## Alternatives

- **Generalise the toast**: a light skin, no timer. Rejected: the toast sits at the top, clear of the reply area, which suits a word that leaves; a notice that stays and is acted on belongs where the hand is.
- **A bar docked above the bar of the boxes**, part of the page and covering nothing. Not chosen: the product owner preferred a card, which stands out from the page instead of reading as part of it.
- **A tinted line under the head.** Rejected: far from the thumb on a phone, and it pushes the thread down.
- **Keep the toast for messages that offer nothing.** Rejected: two widgets for one kind of word.
- **Let every notice stay until closed.** Rejected: a member who saves a form ten times would close ten cards, and an **Undo** offered after its time would take back what the mailbox was already told.

## Consequences

- On a phone the card covers the foot of the page under it, Reply included: four seconds after a save, until it is closed after an error or an offer.
- Nothing changes on the server, in the specification or in the schema.

## What would reverse it

Members who close the card each time without reading it, or who miss Reply under it: the docked bar would then replace it.
