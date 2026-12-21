# 0124 — The menu of the workflow has no heading

> Amended by [0130](0130-no-move-is-put-forward.md): no natural move ends with an arrow; `workflow.otherSteps` is gone too.

> **Amends [0058](0058-the-header-of-a-thread-draws-the-workflow-as-a-path.md)**: its menu set the steps under *Go back*, *Move forward* and *Other steps*, and drew a step no natural move leads to quieter than the others.

## Context

The menu at the end of the path, and the button of the current step where the path is folded, list the whole workflow. On a phone, for a thread to sort, it read: the current step, *Move forward* over *In our camp*, *In their camp* and *Solved*, then *Other steps* over *Archived* alone. *In their camp* was grey, since no natural move leads there from *To sort*, and the product owner asked why some steps were in strong letters and others not, and whether the headings were needed.

A grey row in a menu reads as one that cannot be chosen, and this one can: nothing forbids a move ([0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)). The strong letters said what the arrow at the end of the row already said. And the headings said what the order of the rows says: the menu is the workflow from top to bottom, around the current step, so what is above it goes back and what is under it moves on. They cost a line each, on a menu of five rows, and one of them stood over one row.

## Decision

- **No heading.** The steps of the path in their order, the current one filled and ticked; then, after a hairline, those the path does not show.
- **Every step but the current one alike.** None in strong letters, none quieter. A step a natural move leads to ends with its arrow, back or forward, and what that move says is its tooltip, as on the path.

## Alternatives

- **Keep the headings, drop only the grey.** Rejected: the headings repeat the order, and *Other steps* over one row is a heading for nothing.
- **Hide the steps no natural move leads to.** Rejected: a move there is rare, not wrong, and the menu is where it is offered on a thread.

## Consequences

- The menu is two to three rows shorter, which a phone sees most.
- The translation keys `workflow.goBack` and `workflow.moveForward` go; `workflow.otherSteps` stays, for the menus of a selection and of the sender of a thread.
- Nothing of the server, the specification or the schema changes.

## What would reverse it

Members who move a thread back without meaning to, because nothing above the current step says *back* but its arrow: a heading over those steps would come back.
