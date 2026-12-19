# 0063 — The process is a kanban, and the first thing seen

> Who wrote last as a switch is superseded by [0113](0113-who-wrote-last-is-a-filter-of-the-menu.md): it is a section of the menu of the filters.

> Amended by [0110](0110-the-process-is-shown-as-a-kanban-or-a-list.md): a member may show it as a list, as their browser remembers.

> **Partly superseded by [0084](0084-a-board-is-filtered-by-one-button-wherever-it-is-shown.md)**: the line of filters is one button and its menu, on every board, a list as a kanban; a board kept is filtered as the process is. The rest stands.

> **Amends [0057](0057-every-list-of-threads-is-a-board-said-by-its-definition.md)**: the board of every step at once was a list, in no menu, where a search went beyond its step. It is now the process: a kanban, the first entry of the menu.

## Context

A newcomer who connected a mailbox landed in a list, *In our camp*, which was empty: everything they had stood in *To sort*, another entry of the menu. That threads move between five steps, by their hand, was said by five entries under a heading and by the path in the header of a thread, once one was open. Nothing showed the workflow as a whole, and the screen that does, a kanban, was only reached by making a board and choosing its mode.

The board of every step at once existed already ([0057](0057-every-list-of-threads-is-a-board-said-by-its-definition.md)), as the list a search leads to.

## Decision

- **The board of every step is the process, and it is a kanban**: a column per step, the cards dragged from one to another. Its definition says so (`definitionOfEveryStep`), and no screen was written for it.
- **It is the first entry of the menu, named *All conversations*, and where one starts**: it says what the board holds in words nobody has to learn, and the columns say the process: an address that names no page leads to it (`home`, `web/navigation.ts`). It is at `#/process`.
- **The steps are its children**: set in under it along a line, always shown, each with its count. The heading they stood under is gone: the entry says it.
- **Searched, it is a list.** A kanban is not searched; the search that goes beyond a step still leads to every step at once, at the same address with what is searched. `#/search`, where it was, still leads there.
- **It is filtered where it is seen, by a filter that is a board's.** On the line of its title, so that they take no height of their own, it is filtered on where a thread stands, the mailboxes, the values of each attribute of the organisation, and who wrote last; a filter stands there as a button with the menu of values an attribute of an email has, several of which may be chosen, and with its own cross once it is set. A large screen has who wrote last always there, as a switch, since it is the question asked of a mailbox most often, and *More filters* for everything else: two more filters were offered there at first, and the line was too long in French for what they taught; a narrower one has what is set, and *Filter*. The bar is never cut in two: it goes whole under the title when the line cannot hold it. What it says is a `BoardFilter`, kept in the address (`?filter=`) and read by the server (ReadProcess): the definition of the process carries it, and no screen filters cards itself.
- **What is filtered is kept as a board in one step.** *Keep as a board* opens the form of a new board with the same filter, as a kanban: only its name is missing. A member learns what a board is by having made the filter of one.
- **Who wrote last is a condition of a board** (`lastWord`: `theirs` or `ours`), said of the newest email of a thread. It is what tells a thread that waits in the wrong camp: in their camp, and they wrote last.
- **The process is read a step at a time**: for each step, how many threads the filter keeps there, and the hundred most recent. A long past of solved and archived threads takes no room from what is to sort.
- **A small screen keeps the steps.** Below 860 px the bar at the bottom holds the five steps without the process, and one starts in *In our camp*.

## Alternatives

- **A tree that folds.** Rejected: five children do not need hiding, a chevron is one more thing to learn, and folded, the counts that say where work waits are gone.
- **Keep the heading, and add the kanban as a sixth entry.** Rejected: it reads as one more list among six, where it is the whole of which the five are parts.
- **A tour that explains the workflow.** Rejected for what a screen can show by itself: fourteen cards in *To sort* and four empty columns say what is to be done.
- **Filter the cards in the browser.** Rejected: the kanban would filter what it happened to read, and the board kept from it would show other threads than the ones seen.
- **Ask for the name of the board in the bar, and make it at once.** Not taken: the form shows the conditions as a board says them and what they match, which is where one learns to change them; it costs one screen.
- **Every thing that can be filtered on as a button of the line, set or not.** Built second, and rejected: it shows what can be done, but an organisation with ten attributes has a line of ten names, and a single cross after the last of them read as its own.
- **Lists of the browser (`select`), one value each, in a bar of their own.** Built first, and rejected: they looked like nothing else in the interface, said one value where a board says several, and took a line of the screen.
- **The kanban on a small screen too.** Rejected: one column fits, and a column alone is the list of a step, which the bar already leads to.

## Consequences

- A kanban a member kept still reads the 200 most recent threads of every step at once (ReadThreadsOfBoard): only the process is read a step at a time.
- The filters say no sender, keyword or date, and nothing a thread must not be: the form of a board does.
- A board a member kept says its conditions where the process has its filters, as a reminder, on one line that a press opens, with the way to its form right after them: filtering a kept board further, for a moment, is not done.
- The getting-started path still ends in the first email to sort, not on the kanban.
- The addresses of the steps do not change.

## What would reverse it

Members who work from one step all day and find the kanban in their way each morning: then where one starts would be theirs to say, and the process would stay the first entry.
