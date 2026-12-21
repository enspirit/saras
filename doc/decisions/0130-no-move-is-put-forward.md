# 0130 — No move is put forward

> **Amends [0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md), [0058](0058-the-header-of-a-thread-draws-the-workflow-as-a-path.md), [0066](0066-an-organisation-chooses-the-words-of-its-workflow.md) and [0124](0124-the-menu-of-the-workflow-has-no-heading.md)**: the natural moves are gone. **Supersedes [0076](0076-what-is-said-of-a-sender-is-offered-beside-reply.md)** where it put the steps that put a conversation away beside Reply.

## Context

The workflow named, for each step, the moves that naturally follow it (`MOVES`: from *To sort*, *Put in our camp*, *Mark as Solved*, *Archive*…). Once the path of a thread showed every step one click away ([0058](0058-the-header-of-a-thread-draws-the-workflow-as-a-path.md)), they were left with three uses: an arrow beside a step in the menu of the path, the tooltip of a step on the path, and the words of the buttons beside Reply on a conversation to sort (*Archive*). A fourth, buttons for the threads ticked in the list of one step, could no longer show: a step's list is not ticked.

Each workflow said every move again in its own words, and the moves were a fixed graph between the five keys: one more thing to carry the day the steps become the organisation's own. The product owner asked to drop the arrows and the tooltips, and to replace *Archive* by something about rules.

## Decision

- **No move is put forward over another.** The path draws every step alike, without a tooltip; its menu ends the current step with its tick, and no other with an arrow. `MOVES`, `movesFrom` and the way a step lies (back, forward) are gone from `shared/workflow.ts`; a step on the path is only the one the thread stands in, or another.
- **A conversation to sort that someone else started offers rules beside Reply**: *Make a rule*, a menu of the rules of its first email (its sender's address, their domain, its subject, every newsletter), the same as the menu of that email. Moving it is the path's, at the top.
- **Once it is put away, the notice offers *Make it a rule…***, which opens the rule of its sender filled in with that step, as *Always…* did ([0122](0122-always-is-offered-once-a-thread-to-sort-is-put-away.md)): only the words change, which no longer borrow those of a move.
- **Threads ticked are moved by the menu of every step.**
- The words of the moves go from every language and every workflow.

## Alternatives

- **Keep the moves for their words, drop only the arrows.** The words were what made *Archive* and *Always archive*: keeping them keeps a graph between steps whose only use is a label.
- **Derive the moves from the kinds of the steps** (the next active step, done, back to the source). Possible the day steps are the organisation's; nothing asks for them now.
- **Keep a button per sink beside Reply, named after its step.** It puts one decision of sorting forward over every other, which the rules now say better, and the path already offers.

## Consequences

- One click to archive a conversation to sort becomes two, through the menu of the path; a rule makes it none for the next ones.
- A workflow is its five step names and the sentences that mention them; `test/unit/workflow.test.ts` no longer asks for moves.
- US-23 and US-24 and [the design](../4-design.md) say so.

## What would reverse it

Members who look for the next step and do not find it among the others, or who miss archiving a conversation to sort in one click: then the step put forward is said by the kind of the steps, not by a list of moves.
