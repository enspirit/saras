# 0077 — A rule is applied now, to what it speaks of

## Context

A line of the senders spoke at the next fetch, and of nothing that was kept ([0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)): the thread a member wrote it from was moved by that member, and the sender's other threads to sort stayed to sort. A member who says *always archive* of a newsletter, with three of its issues before their eyes, then archives two by hand.

Two ways were tried in words and one in code. Offering the others in a toast, for the member to move, kept the principle and asked a second question of somebody who had just answered it. The product owner's word settled it: **always means always**. The threads to sort that the rule speaks of are the rule's to move, when it is written as when they arrive.

What was left to choose is where that is said. The browser could name the threads; an operation of the senders could take a line. Both put, outside the rule, what the rule speaks of.

## Decision

- **A rule says everything of itself** (`rules/computations/rules.ts`): what happens to a thread for it to be asked (`events`: it starts, at a fetch, or a member asks that the rule be applied now, and nothing else), the step the thread stands in for it to speak (`from`), what else is true of the thread (`when`), and what it gives from what the organisation keeps for it (`gives`). The senders: a thread that starts; that stands in the source of the workflow ([0074](0074-a-step-says-what-it-is-to-the-workflow.md)); that somebody else started, as [the sides](../7-us-and-them.md) say it; in which no reply was written; the most precise line its sender meets.
- **One operation applies a rule now**: [ApplyRule](../../tests/operations/specification/rules/operations/ApplyRule.yml), named by the rule's kind and nothing else. It reads the threads that stand where the rule speaks, in the mailboxes the member may use, asks the rule of each, and writes what it gives; it tells how many threads it moved. It knows nothing of senders: a rule added is applied by it.
- **Asked at a fetch or applied now, it is the same definition.** `started.ts` asks it of the thread a batch starts, which stands in the source; `ApplyRule` of those that stand there still. One difference, of what is known and not of the rule: a fetch asks nothing of a thread that starts with an answer to an email saras does not hold, since we may have begun it.
- **A thread a rule moves says so**, now as at a fetch (`status_rule`), and stops saying so when a member moves it.
- **In the interface, *Always* writes the line, then has the rule applied**, and says *Applied to N conversations*. The thread read is one of the N: the rule moves it, not the member. Writing a line moves nothing by itself ([SortSender](../../tests/operations/specification/rules/operations/SortSender.yml)): who writes one elsewhere applies the rule or waits for the fetch.
- **What *Always* did is taken back from its toast**, with two operations that exist: the line is put back as it was, or taken away when there was none, and the conversations the rule moved, which `ApplyRule` names by their first email, are moved back to sort by the member (`BulkMoveEmail`). A conversation moved back says no rule, as any a member moves.

This replaces, in 0071, *a rule changes nothing that is kept*: it changes nothing a member placed.

## Consequences

- **The source is where nobody spoke.** A thread a member put back to sort stands there as one nobody looked at: nothing moves it by itself, no fetch asks a rule of a thread that started already, and a rule a member asks to be applied now moves it. The workflow does not tell the two apart, and a member who puts a thread back to sort says, in effect, *decide again*.
- A member applies the rule in the mailboxes they may use. A line an administrator writes for every mailbox reaches a private mailbox when its owner applies the rule, or at its next fetch.
- Applying is by the whole rule, not by the line just written: an older line whose threads were never moved, because it was written before this, moves them too. That is what the rule says of them.
- A wide pattern sweeps what is to sort without asking. The toast says how many; taking it back (the line gone, and what it moved back to sort) is not built.
- Applied twice, it moves nothing the second time; two members applying at once move each thread once (`sortByRule` moves only what still stands where it was read).

## What would reverse it

A rule whose effect cannot be taken as lightly as a step: one that sends, or erases. Applying such a rule to what is kept would be asked first, with what it is about to do. Or members surprised by what a line swept, often enough that the count should be shown before and not after.
