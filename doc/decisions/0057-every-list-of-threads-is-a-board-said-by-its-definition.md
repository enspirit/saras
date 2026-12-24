# 0057 — Every list of threads is a board, said by its definition

## Context

The interface listed threads in three ways that had grown apart from one idea. A box, one per step of the workflow, was a row of a table in the browser (`web/pages/boxes.ts`) and a page of its own. A board a member kept was another page, which called the first with other options when it was a list ([0046](0046-a-board-shows-threads.md)), and a third when it was a kanban ([0047](0047-a-board-says-how-it-is-shown.md)). What differed between them was said in the code that called, option by option: a box is not ticked and a board is; a reply is written in two boxes out of five, because the code that reads a thread asked the workflow; a card shows every attribute of the organisation, because nothing said otherwise.

A box is a board: the threads standing in one step are those a filter on "Stands in" keeps, and the server lists the same emails for both. And the workflow, written in `shared/workflow.ts` today, is meant to become the organisation's to say: what a step shows could no longer be a table in the browser.

## Decision

- **Every screen that lists threads is a board, and a board does what its definition says**, a piece of data (`BoardDefinition`, `shared/board-definition.ts`):
  - its **origin**: a board a member kept, by its number, or the workflow, by one of its steps or every step at once;
  - its **filter**: the threads it shows;
  - its **mode**: a list or a kanban;
  - its **behavior**: whether a reply is written from it, or its threads are only sorted (`reply`); whether several are ticked to act on them at once (`bulk`);
  - its **display**: the attributes whose values its cards show, all of the organisation's own, those named, or none (`cardAttributes`).
- **A definition is derived, never written by a screen**: from a board kept (`definitionOfBoard`: its filter and its mode are the member's; a reply is written from it, its threads are ticked, its cards show every attribute), or from the workflow (`definitionOfStep`: the threads standing in the step, as a list, a reply where the step lets one be; `definitionOfEveryStep`, where a search goes beyond its step).
- **One page shows them all** (`web/pages/board-page.ts`): it reads the board its address names, then shows it as its mode says. The list, the kanban and the reading pane ask the definition, and nothing else, what to offer.
- **A board never widens what a step allows.** A reply is written where the board lets one be *and* the step does (`repliesAt`): the server refuses the others, whatever a board says.
- **Addresses do not change**: a board of the workflow is at the address of its step (`#/inbox`), a board kept at its number (`#/boards/3`). One module says and reads them (`web/pages/board-addresses.ts`).

## Alternatives

- **Keep three pages and share their components**, as before. Rejected: the components were shared already; what was not was the answer to "what may be done here", spread over the callers.
- **Make the five steps rows of `boards`, kept by the server.** Not taken now: it is where a workflow of the organisation's own leads, and it changes the specification (ListBoards, ReadThreadsOfBoard, who manages what) and the seeds. The definition is the same piece of data either way; only where it is derived moves.
- **Let the browser read a board of the workflow through its filter**, as it reads one kept. Rejected for now: ListThreads tells the counts of every step with the threads of one, which the menu shows; TryBoardFilter tells neither a search nor more than a few threads. The filter of a step's definition says what it shows; a test holds that it is what the server lists (`test/unit/board-definition.test.ts`).
- **A behavior by step alone, as it was.** Rejected: "only sort from here" is something to say of a board too, of one kept for triage for instance, and a step has no word on what a card shows.

## Consequences

- Nothing a member sees changes: the definitions derived say what the screens did.
- `behavior` and `display` of a board a member kept are the same for all of them until a member can say them: `boards` keeps a name, a filter and a mode. Saying them is a change of CreateBoard and EditBoard, of their types, a migration and the form.
- The board of a step is ticked since conversations are merged from a list ([0157](0157-conversations-are-merged-into-one-card.md)); it could be a kanban, or show no attribute, by what `definitionOfStep` returns: no screen stands in the way.
- The words of a step's board (its name, what it says when empty, what it is for) stay translation keys in the browser, by the key of the step (`web/pages/boards-on-screen.ts`): a step the organisation makes will bring its own name.
- `web/pages/boxes.ts`, `board.ts` and `emails.ts` are gone: `boards-on-screen.ts`, `board-threads.ts`, `board-list.ts`, `board-kanban.ts`.

## What would reverse it

A list of threads that is no board: one whose lines are not what a filter keeps (the emails of one sender across mailboxes a member may not use, say), or whose screen does what no definition can say without a field for it alone. Then that screen would be a page of its own again, and the definition would not grow a field per screen.
