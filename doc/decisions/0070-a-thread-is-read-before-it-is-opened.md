# 0070 — A thread is read before it is opened, and its board is not read again

> **Added to by [0092](0092-a-move-reads-the-board-once-and-says-its-step-at-once.md)**: the board read after a move is the one shown next.

## Context

Opening a thread from a board took 400 to 500 ms in production, and the network said why: five requests, one after the other. The click changed the address, and the page of the address was shown as any page is: the board was read again (`GET /threads?box=…`, the heaviest of the five, for a list the member was looking at), then the thread (`GET /threads/:id`), then the emails its page reads whole (`GET /emails/:id`, one or two), then the email as it was written, in its frame. Each waited for the one before, though only the emails depend on the thread, and nothing depends on the board.

What the browser keeps ([0064](0064-the-browser-runs-operations-and-keeps-the-settings-it-read.md)) is the settings, which change a few times a month. A board and a thread are the day's work: they change with every operation, and by the server itself when mail arrives. They are not kept, and this decision does not keep them.

## Decision

- **The board on screen is held for the pages that show one of its threads** (`web/pages/board-threads.ts`). Opening a thread, going from one to the next, unfolding an email, opening the reply area: each changes the address, and the page of the new address is the same board with a thread open. It shows the board that was on screen, and the server is not asked. Held while it is that board as searched and filtered, and for a minute after it was read: after that the board is read again, as a kanban left alone is.
- **The thread on screen is held the same way** (`web/pages/thread-shown.ts`), with the emails of it read whole so far: unfolding an email asks the server for that email alone, when it was not read yet, and opening the reply area asks for nothing.
- **An operation forgets the board and the thread held, and so does a page asked to be shown again** (`showPage`): a move, a reply, a draft kept, a reply that left are followed by the board as the server has it. So is a thread closed: a board with no thread open is always read.
- **A thread is asked for when a member is about to open it** (`web/ahead.ts`, `threadComing`): when the pointer rests on its card for 80 ms, or presses it, which comes before the click. The thread and the latest email it received, which its card names, are asked together; the other emails its page reads whole, once the thread says which.
- **A reading asked ahead is the page's reading, made early.** It answers one page, once, within ten seconds. `run` forgets every reading asked ahead after any operation, and so does forgetting everything: nothing read before a change is shown after it, and nothing read for one member is shown to another.
- **A page asks for the thread its address names before it reads its board**, the same way: the two no longer wait for each other on a link opened or a page shown again.
- **The email as it was written is left as it is**: a document of its own, in a frame, asked when the thread is shown, under `no-store` like every answer of the server.

## Alternatives

- **One request for a thread and its emails** (`GET /threads/:id` answering the emails read whole with it). It would take the last step out of the waterfall where nothing was asked ahead: a touch screen, a keyboard. Not taken yet: which emails are read whole is the address's to say (those unfolded, the one answered), so the server would guess or be told, and ReadThread would be another observation to specify. It is the next step if the press-to-click head start proves too short.
- **Keep boards and threads as the settings are kept** (0064), forgotten by the operations that change them. Rejected: every operation of the day's work changes them, and so does the server; what would be kept is what is most often untrue.
- **Let the browser's cache answer** (`Cache-Control: private, max-age`). Rejected: the answers of the server are `no-store`, and a mail written to a disk of the browser is what that header is there to prevent.
- **Show the thread from its card while it is read.** The card has the subject, who wrote last and how the last email starts. Not taken: the top of a thread carries the buttons that move it and its attributes, which come with the email; a pane that fills in twice reads as slower than one that waits 100 ms.
- **Ask ahead on every card on screen.** Rejected: twenty threads read for one opened, and a log that says the member read them.

## Consequences

- A click on a card makes two or three requests instead of four or five, two of them together, and none when the pointer rested on the card: the thread is on screen in the time the browser takes to draw it.
- A board with a thread open may be up to a minute behind the server where it was read again at every thread opened: mail fetched meanwhile is seen at the next move, reply or thread closed, or a minute later.
- A pointer that rests on a card and leaves asks the server for a thread nobody opens: two small requests. The log says ReadThread and ReadEmail for it, as for a thread opened.
- A touch screen has the press only: the thread and its latest email leave some 100 ms before the click.
- Unfolding an email, or opening the reply area, still shows the page of the new address again, and asks the server for nothing but an email not read yet.
- A thread open may be up to a minute behind the server too: an email that arrives in it meanwhile is seen at the next operation, or when the thread is opened again.

## What would reverse it

Members acting on a card that is no longer true often enough to be told of: the board would be read again behind the thread, without the thread waiting for it. Or readings asked ahead that are mostly not used (a log full of threads nobody opened): the resting pointer would go, and the press would stay.
