# 0081 — A line of the senders gives values, and is written from any email

> **Renamed by [0088](0088-the-senders-are-the-first-condition-of-a-sorting-line.md)**: the senders are the sorting lines, whose first condition is who wrote; what this record decides stands.
>
> **Builds the end of step 2 of [0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)**: a line gives any value, not only a step. It adds to [0076](0076-what-is-said-of-a-sender-is-offered-beside-reply.md) a second place a line is written from, and to [0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md) what Undo takes back of a value.

## Context

A line of the senders gave one thing, a step that puts a thread away, and was written from two places: *Always* under an email to sort ([0076](0076-what-is-said-of-a-sender-is-offered-beside-reply.md)), and the page of the senders, where the address had to be typed. The product owner, reading a thread, wanted to say what a known correspondent's mail is (its topic, its priority, who takes care of it) without copying an address out of the email, which proved impossible in practice; and to say it without saying where the thread goes, which is often not known yet.

0071 had said both already: "Stands in" is an attribute like the others, a line gives values by the key of their attribute, and a member's word is never undone by a rule. The engine had been cut for it ([0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md): `gives` is the rule's, and one operation applies any rule). What was left was the value itself, and where a member writes it.

## Decision

- **What a line gives is values, by the key of their attribute**: `{ status: 'todo', 1002: '1' }`. A step, any but the source; a value of each of the organisation's own attributes, one of its values (a member, for an attribute of members). Each is optional, and the line gives something: with no step, what it speaks of stays to sort, with its values.
- **A rule gives a value where the thread has none, or has one a rule gave**, and the value says so: `{ value, rule: 'senders' }`, as `status_rule` says it of the step. A value a member gave stays, whatever the line says; one they give after is theirs. It is the same computation at a fetch and when the rule is applied now (`rules/computations/given.ts`).
- **A rule speaks of the threads to sort, and of nothing else**, values as steps. The product owner chose it over filling the empty attributes of what is sorted already: a thread a member placed is theirs ([0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md)).
- **Applied now, the rule changes a thread when it gives it something it lacks**, a step or a value, and names it among what it changed. Applying it twice changes nothing the second time.
- **Undo takes back what it gave, where nobody changed it since**: back to sort, where it moved a thread that still stands there by the rule; and each value it gave is what the rule gives once the line is put back, or none. What it gave is read from the rule before the line is put back, whichever line gave it, as for the step.
- **An email somebody else wrote offers, once unfolded, a rule for who wrote it**: in the menu beside its Reply, this address or everyone at its domain, in any conversation, wherever it stands. It opens the form of the line in a dialog, over the conversation: the pattern, the mailbox the email arrived in, what a line kept for that pattern there gives already, or nothing. Saved, it is `WriteSortingLine`, as on the page, and says how many conversations it changed, with Undo. *Always* also offers it, as *Write a rule…*.
- **The page and the email open one dialog** (`web/pages/line-fields.ts`, `line-dialog.ts`): *New line* and *Edit* on the page of the senders open it over the table, and the page of its own goes. It holds who, the mailbox, where the conversations go or that they stay to sort (what a new line starts from: no step is named for it), then *And also*: the values it gives, one at a time (`ValuePairs`). Only the pairs given are shown, an attribute and its value, which a click changes and a cross takes away; *Add a value* asks for an attribute, found by its name, then for its value, and the pair joins the others.

## Alternatives

- **Generalise the line, not a second rule.** A rule of values per attribute, beside the senders, was the shape 0043 removed. A line already holds what it gives by key; a value is one more key of it, and the table, its index and its operations are those of 0071.
- **Fill what is sorted already, where it is empty.** Rejected by the product owner for now: it reaches threads a member placed, and a line written for new mail would rewrite months of conversations. What would bring it back is below.
- **A step required, as before.** Rejected: a member who knows what a correspondent writes about rarely knows where each of their conversations goes.
- **The page of the senders, opened with the address filled in.** Leaves the conversation the member was reading, for a form they come back from. The dialog is the page's form, where the email is.
- **A choice per attribute, each with *No value*.** The first form listed every attribute; the product owner asked for a form that shows only what the line gives. The bar of a conversation's header (`AttributeBar`) was built first, as he had picked it among three mock-ups; with a dozen attributes it showed every one that the line does not give. He then asked for a component of its own, mocked up on a canvas before it was built: an attribute, then its value, again. It is not the filters of a board (`FilterBar`): an attribute there takes several values, and says which conversations are shown; here it takes one, which is given.
- **The sender's name as the button.** The row of an email is itself the button that folds it; a menu beside Reply is a control of its own, and holds more later (copying the address, say).
- **Undo that puts back exactly what each thread had.** It needs what each thread held to travel with the answer and back. What the rule gives once the line is put back is the same in every case but a line written before 0077 and never applied, which the rule moves then as applying it would.

## Consequences

- `Gives` of the specification is an open record (`{ status :? …, ...: String }`); that it gives something, and that each value is its attribute's, is the server's to say: `rules.givesNothing`, `rules.invalidGives`.
- A thread's values are `{ value }` or `{ value, rule }`. Boards read the value and nothing else; the reading view says *A rule gave this conversation values*, with the way to the senders, while one of them is a rule's.
- An attribute deleted, or a value taken out of a choice, leaves the lines that gave it as the threads that had it: unseen. The page of the senders shows what is still an attribute's; a line that gives nothing else is still a line, which gives nothing.
- The fetch writes the values with the thread it starts, in the same statement ([0061](0061-a-folder-is-read-two-ways.md)); applying and Undo write what each thread holds from now on, where it still holds what was read of it.
- No migration: `gives_json` and `attributes_json` were records already. During an upgrade, a server of the previous version reads a value given by a rule as a value (it reads `value` alone), and refuses to write a line that gives no step. It does not know such a line: at its fetch, what the line speaks of starts to sort and says, wrongly, that a rule put it there, without its values; applied now from it, the rule fails. Both last as long as the upgrade.

## What would reverse it

Members who write lines for a topic and find their sorted conversations without it, often enough that saving should fill what is empty everywhere; or values given by rules that members cannot tell from their own, which would say a value given by a rule must be shown as such on the card too.
