# 0058 — The header of a thread draws the workflow as a path

> Amended by [0130](0130-no-move-is-put-forward.md): a step has no tooltip, and nothing says which way it lies.

> **Amended by [0124](0124-the-menu-of-the-workflow-has-no-heading.md)**: its menu has no heading, and every step but the current one is drawn alike, the natural moves marked by their arrow alone.

> **Completes [0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md) and [0050](0050-the-steps-of-a-thread-say-whose-turn-it-is.md)**: the header of a thread offered the natural moves of its step as buttons that each said a sentence, and said nowhere which step the thread stood in.

## Context

The header of an open thread held the moves the workflow names from its step, as ghost buttons: *Put in their camp*, *Mark as Solved*, *Back in our camp*. Three things were wrong with them. The step the thread stands in was not shown: one read it from the list beside, when there was one, and not at all over a kanban. A move back looked exactly like a move forward. And each button was a sentence, 20 to 30 % longer in French, so two of them already wrapped under the subject on a laptop.

Four ways were drawn side by side on the workflow of today, then on a workflow of seven steps with longer names, in French and in German: a chip for the step and two kinds of button; the path; the step as a button that opens the moves; a tinted line under the subject.

## Decision

- **The header draws the path** (`WorkflowPath`): the steps of the workflow in their order, on one line, the one the thread stands in filled with its colour. Direction is position: what is on its left goes back, what is on its right moves on.
- **The place of a step says the way, and no button says a sentence.** Every step but the current one looks alike on the path, and its place says the way: a step raised because a natural move leads to it read as a second current step, and confused. What a natural move says (*Mark as Solved*) is the tooltip of its step, and its name to a screen reader; in the menu, such a step is in strong letters with its arrow. Any other step is on the path too, one click away: nothing forbids a move ([0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)).
- **A step says whether the path shows it** (`shown`, in `shared/workflow.ts`; since [0074](0074-a-step-says-what-it-is-to-the-workflow.md), it follows from the kind of the step: a sink is not on the path). A step that leaves the path, as *Archived* does, is not on it: it would lengthen every path for a move that is rare. The path of a thread that stands in such a step shows it apart, filled.
- **A menu at the end of the path is the whole workflow**, from top to bottom: the steps before the current one under *Go back*, the current one filled, those after it under *Move forward*, and the steps the path does not show under *Other steps*. It is always there.
- **The path never breaks.** It sits beside the subject while the subject keeps its room, takes the line under it otherwise, and where it does not fit on a line of its own the header shows the current step alone, as a button in its colour that opens the same menu. What decides is the room the header has, measured, and not the width of the screen: a longer language or a longer workflow folds earlier.
- **Which way a step lies is read from the order of the steps**, and which moves are natural from the moves the workflow names (`pathFrom`): the workflow says nothing more than it did, but `shown`.

## Alternatives

- **A chip for the step, a quiet button for a move back and a framed one for a move forward.** Rejected: the smallest change, and it keeps the sentences, which is what wraps.
- **The step as a button that opens the moves, with the move forward as a button beside it.** Kept in part: it is what the header shows where the path does not fit, without the button beside it, which is a sentence again.
- **A line of its own under the subject, tinted with the colour of the step.** Rejected: 44 pixels of every thread, where the path takes them only when the subject is long.
- **The whole path, every step on it.** Rejected: seven steps do not fit beside any subject, and the steps that leave the path are the ones a workflow has most of (archived, spam).
- **Steps no natural move leads to shown as their icon alone, when room lacks.** Not kept: a third shape between the path and the step alone, for a case the fold already answers.
- **Fold on the width of the screen.** Rejected: the same screen holds the path in English and not in French, beside a list and not over a kanban.

## Consequences

- The header says where a thread stands, which it did not, over a kanban as beside a list.
- A move to a step no natural move leads to is one click on a thread, where it was the list's alone to offer, for the threads ticked.
- The sentences of the moves are no longer read on a thread: they are tooltips there, and still the buttons of a selection in a list.
- Where the path is folded, every move is two clicks: the step, then where to.
- A workflow of an organisation's own, the day there is one, says for each step whether the path shows it; five steps shown is what a path holds on a laptop in French.
- The head of the reading pane is one column no wider than the pane, so that what does not fit in it can know.

## What would reverse it

Members who do not find a move on the path because it does not say a verb: the natural move forward would then be a button with its sentence again, beside the step. Or workflows whose paths are folded on most screens: the step and its menu would then be the header everywhere, and the path a view of the menu.
