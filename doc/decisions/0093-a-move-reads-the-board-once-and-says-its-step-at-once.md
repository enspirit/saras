# 0093 — A move reads the board once, and the path says the new step at once

> **Adds to [0070](0070-a-thread-is-read-before-it-is-opened.md)**: what follows a move of the thread open.

## Context

Moving the thread open with the path at the top right (to *Solved*, say) was slow in production: two `POST /boards/process` one after the other, about 600 ms each, after the move itself (`POST /emails/:id/status`) and before the page showed anything of it.

The board read after a move asks whether the thread is still on it: if not, it leaves before the reader's eyes; if it is, the page is shown again. Shown again with `showPage`, which forgets the board and the thread held (0070), so the page read the board a second time, the one just read, and then the thread. Meanwhile the path showed the step of before: the move was done, and nothing said so but the toast.

## Decision

- **The board read after a move is the board shown next** (`boardAfterMove`, `web/pages/board-threads.ts`). It is held as the board on screen, and the page is shown again with what is held (`showPageAsRead`, `web/navigation.ts`). A board read after the move is the board as the server has it: 0070 holds.
- **The thread is asked with that board** (`threadComing`), not after it: the two are read side by side, once the move is done.
- **The path says the new step as soon as the server moved the thread**, before the board is read (`decisions`, `web/pages/reading.ts`). Until the server answers, the step is awaited, as [0067](0067-a-thread-is-moved-once-what-was-sent-has-left.md) says.
- **A kept board still reads the boards of the menu** after a move, beside the board: its count changed.

## Alternatives

- **Do not read the board after a move; work out in the browser whether the thread is still on it.** Rejected: the filter of a board is the server's to apply (attributes, whose turn it is, a search), and the counts of each step would be guessed.
- **Show the new step before the server answers.** Rejected: a move waits for what was sent to leave (0067), and may fail; the awaited step says it is under way, and the server answers in tens of milliseconds.

## Consequences

- A move of the thread open makes one reading of the board instead of two, and the thread is read beside it rather than after it: about half of what the reader waited for.
- Each reading of the process is still what it was. It reads up to a hundred threads of each step, each line with what the thread says of its first, newest and answered email: where it stays slow, the next step is on the server, with `EXPLAIN ANALYZE` on the production database.

## What would reverse it

A board read after a move that shows what was true before it: something run between the move and the page shown again that the board held does not see.
