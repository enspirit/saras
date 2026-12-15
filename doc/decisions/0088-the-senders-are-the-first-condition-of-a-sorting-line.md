# 0088 — The senders are the first condition of a sorting line

> **Renames what [0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md), [0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md) and [0081](0081-a-line-of-the-senders-gives-values-and-is-written-from-any-email.md) call the senders**: what they decide stands, said of the sorting lines.

## Context

The senders are the one rule of an organisation ([0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)): a table of lines, each a pattern of who begins a thread, the mailbox it holds for, and what the threads it speaks of are given. Applying it now ([0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md)) and giving values ([0081](0081-a-line-of-the-senders-gives-values-and-is-written-from-any-email.md)) were cut so that nothing in the engine knows the condition is a sender.

The product owner's next needs are lines that speak of something else as well as, or instead of, who wrote: the words of a subject, and an email that is a newsletter. A line without a sender is no longer a line of the senders. Two ways were open: add these conditions to the table of the senders, which then holds lines that name no sender, or say what the table is before it grows.

## Decision

- **The table of the senders is the table of the sorting lines**, and the sender is its first condition. A line says who it speaks of, the mailbox it holds for and what it gives; for now, who it speaks of is a pattern of who began the thread, as before. The conditions that come next are columns of the same line.
- **Nothing it does changes.** The most precise line speaks, nobody orders the lines, a member's word is never undone, writing a line applies it, Undo takes it back.
- **The names follow**: the table `sorting_lines`; the rule kind `sorting`, which a thread keeps in `status_rule` and in what a value says of who gave it; the operations [WriteSortingLine](../../tests/operations/specification/rules/operations/WriteSortingLine.yml), [ForgetSortingLine](../../tests/operations/specification/rules/operations/ForgetSortingLine.yml), [TakeBackSortingLine](../../tests/operations/specification/rules/operations/TakeBackSortingLine.yml) and [ListSortingLines](../../tests/operations/specification/rules/observations/ListSortingLines.yml), at `/api/sorting-lines`; `ApplyRule` with the kind `sorting`; the page of the senders is the page of the sorting rules (*Sorting rules*, *Règles de tri*). The menu beside Reply keeps its words: it is about who wrote the email, and writes a line whose condition is that.

## Alternatives

- **Generalise the senders without renaming them**: a pattern that becomes optional, a subject and a newsletter beside it, in `sender_lines`. The model is the same, which is what this record keeps. Rejected by the product owner: a list of the senders that holds lines naming no sender says the wrong thing to whoever reads it, the code and the page alike.
- **A second table for the lines that speak of a subject or of newsletters**, beside the senders. Rejected: the same columns of what is given, the same mailbox, the same precedence and the same operations, twice; the twin that [0078](0078-what-a-member-writes-is-kept-in-one-table.md) had to undo. The table is generalised, not doubled.
- **A rule per condition**, each with its own lines. Rejected for the reason 0071 rejected a rule per sender: rules to order, read as a program.
- **Rename when the second condition comes.** It would mix a rename and a change of behaviour in one change, harder to review and to take back.

## Consequences

- Migration `0036-the-senders-are-sorting-lines` renames the table, its indexes and its sequence, and names `sorting` the rule each thread says put it where it stands or gave it a value. It leaves `sender_lines` as a view of the table, which a server of the previous version reads and writes as before; a later migration drops it, and renames again what that server marked `senders` meanwhile. During an upgrade, that server does not tell a thread the rule placed as the rule's, and Undo from it takes nothing back: it reads `senders` where the database says `sorting`. Both last as long as the upgrade.
- An interface loaded before this version asks `/api/senders`, which is gone: it is told the route does not exist until it is loaded again.
- The seeds name the table `sorting_lines`; the Backgrounds `test/senders` and `test/senders-late` keep their names, as their lines all speak of senders.
- The specification of the rules says `sortingLines` and `sortingLine(id)` where it said `senders` and `sender(id)`.
- Nothing that sweeps the lines changes: they go with their organisation, and a line of a mailbox with that mailbox, as before.

## What would reverse it

Lines that, conditions added, still nearly all speak of a sender alone, with members who look for *Senders* and do not find it: then the page is named after them again, the table keeping its name.
