# 0077 — A rule is applied now, to what it speaks of

> **Renamed by [0088](0088-the-senders-are-the-first-condition-of-a-sorting-line.md)**: the senders are the sorting lines, whose first condition is who wrote; what this record decides stands.

## Context

A line of the senders spoke at the next fetch, and of nothing that was kept ([0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)): the thread a member wrote it from was moved by that member, and the sender's other threads to sort stayed to sort. A member who says *always archive* of a newsletter, with three of its issues before their eyes, then archives two by hand.

Two ways were tried in words and one in code. Offering the others in a toast, for the member to move, kept the principle and asked a second question of somebody who had just answered it. The product owner's word settled it: **always means always**. The threads to sort that the rule speaks of are the rule's to move, when it is written as when they arrive.

What was left to choose is where that is said. The browser could name the threads; an operation of the senders could take a line. Both put, outside the rule, what the rule speaks of.

## Decision

- **A rule says everything of itself** (`rules/computations/rules.ts`): what happens to a thread for it to be asked (`events`: it starts, at a fetch, or a member asks that the rule be applied now, and nothing else), the step the thread stands in for it to speak (`from`), what else is true of the thread (`when`), and what it gives from what the organisation keeps for it (`gives`). The senders: a thread that starts; that stands in the source of the workflow ([0074](0074-a-step-says-what-it-is-to-the-workflow.md)); that somebody else started, as [the sides](../7-us-and-them.md) say it; in which no reply was written; the most precise line its sender meets.
- **One operation applies a rule now**: [ApplyRule](../../tests/operations/specification/rules/operations/ApplyRule.yml), named by the rule's kind and nothing else. It reads the threads that stand where the rule speaks, in the mailboxes the member may use, asks the rule of each, and writes what it gives; it tells how many threads it moved. It knows nothing of senders: a rule added is applied by it.
- **Asked at a fetch or applied now, it is the same definition.** `started.ts` asks it of the thread a batch starts, which stands in the source; `ApplyRule` of those that stand there still. A thread that starts with an answer to an email saras does not hold is left alone either way: we may have begun it, and the rule says so (`answers`).
- **A thread a rule moves says so**, now as at a fetch (`status_rule`), and stops saying so when a member moves it.
- **Writing a line applies the rule**: [WriteSortingLine](../../tests/operations/specification/rules/operations/WriteSortingLine.yml) keeps the line, or replaces the one it names, then applies the senders as `ApplyRule` does, in one transaction, and says what the line gave before (`was`) and which threads moved. *Always* and the page of the senders call it alike, and say *Applied to N conversations*. The thread read is one of the N: the rule moves it, not the member.
- **What *Always* did is taken back from its toast**, by [TakeBackSortingLine](../../tests/operations/specification/rules/operations/TakeBackSortingLine.yml): the line is put back as it was, or taken away when there was none and it still gives what it gave; and of the conversations `WriteSortingLine` named, those that still stand where the senders put them go back to sort. One a member moved since, or another rule placed, stays where it is.

This replaces, in 0071, *a rule changes nothing that is kept*: it changes nothing a member placed.

## Consequences

- **The source is where nobody spoke.** A thread a member put back to sort stands there as one nobody looked at: nothing moves it by itself, no fetch asks a rule of a thread that started already, and a rule a member asks to be applied now moves it. The workflow does not tell the two apart, and a member who puts a thread back to sort says, in effect, *decide again*.
- A member applies the rule in the mailboxes they may use. A line an administrator writes for every mailbox reaches a private mailbox when its owner applies the rule, or at its next fetch.
- Applying is by the whole rule, not by the line just written: an older line whose threads were never moved, because it was written before this, moves them too. That is what the rule says of them.
- A wide pattern sweeps what is to sort without asking. The toast says how many, and *Undo* takes it back while it shows; past it, the threads are moved by hand.
- Applied twice, it moves nothing the second time; two members applying at once move each thread once (`giveByRule` moves only what still stands where it was read, with no reply written).

## What would reverse it

A rule whose effect cannot be taken as lightly as a step: one that sends, or erases. Applying such a rule to what is kept would be asked first, with what it is about to do. Or members surprised by what a line swept, often enough that the count should be shown before and not after.
