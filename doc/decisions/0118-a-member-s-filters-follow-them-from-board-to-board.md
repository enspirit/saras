# 0118 — A member's filters follow them from board to board

> On a phone, the filters before the loop are superseded by [0140](0140-every-board-head-ends-with-the-same-icons.md): one order everywhere.

> **Changed by [0128](0128-what-is-filtered-is-kept-from-the-menu-of-the-filters.md):** what is filtered is kept from the foot of the menu of the filters, not from the menu ⋯.

> Asked by the product owner on 19 December 2026, after the board folders ([0115](0115-a-board-filters-as-its-filters-menu-does.md), [0117](0117-a-board-may-split-into-sub-boards.md)): a member takes a scope, an attribute on one customer say, and works in it easily, from a board to its sub-boards and back.

## Context

The menu of the filters on the head of a board said its filter in the address of that board alone ([0084](0084-a-board-is-filtered-by-one-button-wherever-it-is-shown.md)). A member who filtered All conversations on one customer, then opened a step, a board or a sub-board, found it unfiltered: the scope was to be chosen again on each. On a board a member kept, the button of the filters counted the board's own filter as if the member had set it, and its cross took the board back to it. On a phone, the button waited behind the menu ⋯ until something was filtered.

## Decision

**What a member adds to a board's own filter, or changes of it, is theirs: it follows them onto every board until they remove it.**

- **A board's own filter is not one of theirs.** All conversations has none, a step has its step, a board kept the filter it was kept with, a sub-board its board's and its value. The member's filters are each thing filtered on (an attribute, the mailboxes, whose turn it is) that the board on screen says otherwise than its own: a value more, a value taken away, another value.
- **A board without a filter in its address is shown with the member's filters over its own**, each thing they chose in the place of what the board says of it; but what makes a board what it is: the step of a step, the value of the attribute a sub-board is of. A filter in the address, a link kept, wins.
- **Changing the filter of a board changes the member's filters**: what the board now says otherwise than its own is theirs; of what they had chosen before, what this board could not show (what makes it) and what it shows as chosen stay theirs.
- **The button counts the member's filters alone**, pressed with its cross while there is one. The cross removes them, on every board, and the board shows its own filter again. Saving them on the board, *Save to this board*, makes them its own and removes them.
- **The menu says it with no sentence.** A thing filtered on is unfolded when the menu opens, its values ticked, its name with how many and nothing else; at its foot, *Reset* removes the member's filters, as the cross does, and *Apply* closes it, what is ticked being applied already. Keeping what is filtered, *Save to this board* and *Keep as a board*, are choices of the menu ⋯ of the board, on a wide screen as on a phone, once the member filters it otherwise than its own. The product owner judged that an explanation in the menu would not be read.
- **The browser keeps them**, as it keeps the language and since when: from one visit to the next, of one organisation, and forgotten when the member signs out. What it keeps is what the menu says, the keys of values and the numbers of mailboxes; nothing of a mail.
- **On a phone, the button of the filters is on the line of every board**, before the loop: since when alone waits behind the menu ⋯.

## Alternatives

- **Generalise the filter of a board** is what this does: the member's filters are said as a board's is (`BoardFilter`), thing by thing, and applied as the menu of the filters applies a choice. No second notion of a filter, no new state on the server.
- **Keep them on the server, with the member.** They would follow the member from one browser to another; but a filter is chosen for the work of the moment, as since when is, which the browser keeps too, and the server would gain a state and an operation for what no other member sees.
- **Keep the filter in the address alone, and carry it in the links of the menu.** A link would then say a filter its board does not keep, the menu would be drawn again on every change, and a visit would start from nothing.
- **Carry the whole filter shown, the board's own included.** The filter of the board *Billing* would follow the member onto *Sales*, which would then show nothing: a board's own filter is what it is, not a choice of the member's.

## Consequences

- No change to the specification, the schema or the server: the member's filters are the browser's, and the server reads each board as filtered, as it did.
- `web/pages/filter-scope.ts` says the decisions, held by `test/unit/filter-scope.test.ts`; `web/pages/filters-kept.ts` keeps them; the page of a board (`board-page.ts`) asks it for the filter of a board whose address says none.
- [US-91](../1-user-stories.md#us-91--work-from-a-board) says it, and the header of a list in [the design](../4-design.md).

## What would reverse it

Members who find a board they did not filter filtered, though the button says so: then the member's filters stay on the board they were chosen on and its sub-boards, and the others start from their own.
