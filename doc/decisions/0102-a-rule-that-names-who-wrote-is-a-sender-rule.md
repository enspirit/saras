# 0102 — A rule that names who wrote is a sender rule; the others are sorting rules

> **Superseded by [0126](0126-a-rule-answers-three-moments-of-a-conversation.md)**: a new email that joins a conversation brings it back to To sort from the steps a setting names, and no line answers it; a line is no sender rule nor sorting rule.

> **Adds to [0088](0088-the-senders-are-the-first-condition-of-a-sorting-line.md) and [0100](0100-the-mailbox-follows-where-a-thread-stands.md)** how the page of the rules shows the sorting lines: in two lists, by whether they name who wrote.

## Context

Since [0088](0088-the-senders-are-the-first-condition-of-a-sorting-line.md), every rule in saras is a sorting line, and the page showed them all in one table, *Sorting rules*. The lines have grown apart since: a line on a reply ([0096](0096-a-sorting-line-may-answer-a-reply.md)) or on a stay ([0099](0099-a-rule-may-answer-a-stay-and-ask-to-delete.md)) moves a conversation from one step to another and most often names nobody, while a line for an address or a domain, written from an email beside Reply, says where what someone writes goes. The product owner wants a member to tell the two apart at a glance: **sender rules**, which give an address or a domain, and **sorting rules**, which give none and move conversations from one column to another.

The model holds a line that does both: a line on a stay may also name who wrote. The split had to say where such a line goes.

## Decision

A sorting line that names who wrote, an address, a domain or a pattern, is a **sender rule**, whatever else it says; a line that names nobody is a **sorting rule** (`familyOf`, `shared/rule.ts`). A case of what becomes of the emails ([0100](0100-the-mailbox-follows-where-a-thread-stands.md)) is neither, and stays in its own part.

- **The page has three parts**: *Sender rules* and *Sorting rules*, both in saras, each with its own table and its own button, then *What becomes of the emails*. The table of the sender rules opens with *From*; the table of the sorting rules has no such column, since none names anyone.
- **The dialog keeps the family it opened with.** A sender rule always has *From*, which cannot be taken away; a sorting rule is never offered it. So a rule never changes list by being edited: a member who wants the other family writes the other rule.
- **A new sorting rule starts on a stay**, the rule that most plainly moves a conversation from one step to another; a new sender rule starts on a conversation that starts, with *From* to fill.
- **Beside Reply**, the menu says which family it writes: *A sender rule for* this address or its domain; *A sorting rule for* its subject, or every newsletter.

## Alternatives

- **Generalise the sorting line**, which is what this is: the two families are one table, one set of operations and one dialog, told apart by a column that is there already. Nothing is added to the model; a second table or a kind of rule would be a twin of the first ([0072](0072-a-member-writes-an-email-that-answers-none.md), [0078](0078-what-a-member-writes-is-kept-in-one-table.md)).
- **Tell them apart by what they answer**: a line on a conversation that starts is a sender rule, the others sorting rules. Rejected: a line on a subject or on newsletters answers a conversation that starts and names nobody, and the product owner's line is the address or the domain.
- **A line that names who wrote and answers a reply or a stay in both lists, or in a third.** Rejected: a member would look for it in two places, or learn a third word.
- **Let the dialog move a rule from one family to the other** by taking *From* away or adding it. Rejected for now: the rule would leave the list it was opened from on save, without a word.

## Consequences

- No migration, no operation, no specification changes: `pattern` is already what the split reads. The server, the seeds and the demo are as they were.
- The words: `rules.familyTitle`, `rules.familyIntro`, `rules.new`, `rules.none`, `rules.editTitle`, `rules.ruleTitle` say the family; `rules.senderRuleFor` and `rules.sortingRuleFor` head the menu beside Reply. What a conversation says of the rule that put it where it stands no longer says *sorting rule*, since it may be a sender rule.
- A condition of a list may be fixed (`ConditionList`, `fixed`): there, and no way to take it away.

## What would reverse it

Members who write rules that name who wrote and move conversations between steps often enough that they look for them among the sorting rules; or a family of rules in saras that is neither, such as the rules of the kind `elo` of [0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md).
