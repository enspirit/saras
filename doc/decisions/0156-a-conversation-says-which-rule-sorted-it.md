# 0156 — A conversation says which rule sorted it

> **Adds to [0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)**, by which a thread says that a rule gave it a step or a value, the line that did.

## Context

An open conversation that a sorting line sorted says *By a rule*, a link to the page of the rules. The product owner wants the details of that very rule, and to look at the headers of the email there. A thread kept the kind of the rule (`sorting`) and not the line: which one spoke was lost as soon as it had.

## Decision

**A thread keeps which sorting line gave it its step and each of its values, and *By a rule* opens that line.**

- **Kept as the line speaks**: at a fetch, on someone writing, on a rest, and applied now. `threads.lines_json` holds the number of the line, by the key of the attribute, the step among them. It is read only where the thread still says a rule gave that: what a member moves or changes is no rule's, and nothing has to be cleared.
- **The line is shown as it is now.** One that gives something else since says so. One taken away, or replaced by another whose conditions differ, is named no more, and that is said: no other is guessed in its place.
- **Of a conversation sorted before**, nothing is known: no line is named, and that is said.
- **The headers are those saras keeps** of the email that started the conversation: who, about what, when, what it answers, and the few that tell automated mail, which are what a line reads. A mailbox read by its servers has a `List-*` header kept as there, without what it said: it is told as present. Nobody in blind copy is told.

## Alternatives

- **Generalise the value of a thread** (`attributes_json`, `{value, rule}`) with the line beside the rule. Rejected: the step is a column and has no such record; and every reading of an email would tell a number nothing but this dialog uses.
- **Always work the line out, and keep nothing.** Rejected: rules change, and a line written later would be said to have sorted what it never saw.
- **Work it out for a conversation sorted before only**, and say that it is likely. Built first, and taken out at the product owner's word: a guess, for the few conversations already there, that fewer show every day.
- **Read the message's whole source from its mailbox.** Not taken now: it is a new question to each of the three kinds of mailbox, slow, and impossible past the retention. What is kept says why a rule spoke.
- **Keep a copy of the line as it was.** Rejected: a member who asks which rule it was wants to change it, and the copy is not what is changed.

## Consequences

- Migration `0057-a-thread-says-which-line-sorted-it`: one column on `threads`. A server of the version before neither reads nor writes it; what it sorts during an upgrade names no line, or one that spoke before.
- One more observation, `ReadRulesOfEmail`, in the module of the rules. The closest there is, `ListSortingLines`, says which lines there are and nothing of a conversation.
- A reset of the organisation empties it with the values. Nothing else sweeps it: it goes with its thread.

## What would reverse it

Members who need to know why an email was sorted and do not find it in the headers kept: the source would then be read from the mailbox.
