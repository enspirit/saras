# 0106 — A member has one last visit, and one control for it

## Context

[0086](0086-a-last-visit-is-of-a-board.md) gave each board a member kept a last visit of its own, the process and its steps sharing another, and put the control that says what is highlighted, and since when, in the header of every board. The product owner found it confusing: the same words, *since your last visit*, meant another moment on each board, and the control, the same on every board ([0086](0086-a-last-visit-is-of-a-board.md) already kept the choice of a moment one for all), looked like a setting of each.

## Decision

**A member has one last visit in an organisation, whichever board they look at, and the control of what is highlighted is one, beside the name of the product.**

- **One last visit.** LookIn names no board: looking at one is looking at saras. It is kept of the membership as two moments, when the member last looked (`looked_at`) and when their last visit ended (`visit_ended_at`). Half an hour away ends a visit, as before; *I have seen everything* ends it for every board.
- **Every board, and every step of the menu, counts from it.** ListBoards since the last visit gives every board the same moment; the browser asks ReadProcess one moment, for the threads and for the steps of the menu alike.
- **One control, at the top left**, beside the name of the product, small, saying the time of its moment alone and its full words in its tooltip; its menu is the one a board had. The header of a board no longer has it.
- **On a small screen**, where the name of the product is not shown, the same control is beside the title of the board, with how many of its threads changed: it is the one control, shown where the screen has room for it.
- **One per member in an organisation, not per person.** What changed is of an organisation: a person of two who looked at one has seen nothing of the other, which is why 0083 kept it on the membership.
- **Not the moment a member was last seen** ([0095](0095-a-member-is-seen-by-any-request.md), `seen_at`). That is touched by any request, a few minutes apart, a page left open and refreshing itself included, and is told to the operators of the installation. A visit is when the member looked at a board, and *I have seen everything* moves its end without their being seen: two facts, kept apart.

## Alternatives

- **Keep 0086, and say the board in the control.** The control would stay in every header, and a member would still have to understand several last visits.
- **Derive the visit from `seen_at`.** One column less, but a tab left open would never let a visit end, and *I have seen everything* would have nowhere to be said.
- **Keep the map of looks (`looks_json`) with one entry.** It would leave a map for one value. *Generalise `memberships.looked_at`*: 0083 had that column for this very moment, and 0086 stopped reading it; it is read again, with one more beside it.
- **Per person, across organisations.** See above.

## Consequences

- Migration 0045 adds `memberships.visit_ended_at`, and gives each membership the look of the place it looked at most recently. `looks_json` stays, unread: a server of the version before goes on writing it while it runs. A later migration drops it.
- ReadProcess still takes `stepsChangedSince`, which the browser no longer sends: a page opened before an upgrade keeps working.
- A page opened before an upgrade that names a board to LookIn is refused, and highlights nothing until it is shown again.
- [User stories](../1-user-stories.md), [the design](../4-design.md), the specification of LookIn, ListBoards and ReadProcess say it.

## What would reverse it

Members who follow one board all day and open another once a week, and ask why the second no longer highlights what came in since Monday: that is what 0086 answered, and a board of their own choosing could then keep a moment of its own, said in its header.
