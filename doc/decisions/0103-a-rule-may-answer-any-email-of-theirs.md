# 0103 — A rule may answer any email of theirs, and Always does

> **Superseded by [0126](0126-a-rule-answers-three-moments-of-a-conversation.md)**: a new email that joins a conversation brings it back to To sort from the steps a setting names, and no line answers it; a line is no sender rule nor sorting rule.

> **Adds to [0096](0096-a-sorting-line-may-answer-a-reply.md)** a fourth event a sorting line answers, beside a thread that starts, a reply and a stay, and **changes what Always writes** ([0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md)).

## Context

The product owner archived a conversation. Its sender wrote again in it, answering their own email; a sorting rule on a reply (*they reply in Solved or Archived: To sort*, [0096](0096-a-sorting-line-may-answer-a-reply.md)) brought it back to **To sort**. From there, *Always archive* that address did nothing: the line it wrote answers a conversation that starts, and this was none. The same happens when the email that sender's follow-up answers is gone from saras: the conversation starts with an answer, and a line on a thread that starts never speaks of such a one, since we may have begun it ([0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)).

The product owner wants to say *I do not care about this sender at all*: whatever they write, wherever it lands, it is put away.

## Decision

A sorting line may answer **any email of theirs** (`on` is `email`): a thread it starts, whatever its first email answers, and a reply of theirs that joins a thread, wherever the thread stands. *Always* writes such a line.

- **It names no step**, as a line on a thread that starts, and speaks of something: who wrote, words of the subject, newsletters. A line that answers every email of everyone would be a setting, not a rule.
- **It is asked where the other lines are, among them**: at a thread that starts, with the lines on a thread that starts; at a reply, with the lines on a reply; applied now, of the threads to sort. The most precise line speaks, as before; at equal precision, the line on that event speaks before the line on any email, so that a member who wrote both for one sender has said the narrower thing on purpose.
- **So a sender rule wins over a sorting rule on a reply.** *Always archive promo@shop.example* names an address; *they reply in Archived: To sort* names nobody. The sender writing again in an archived conversation leaves it archived; anyone else answering there still brings it back.
- **It speaks of a thread whatever began it, and wherever a member wrote**: it reads who wrote this email, not who began the thread. Applied now, it moves the threads to sort its sender began, those whose first email answers one saras does not hold and those a member wrote a reply in, since they are to sort again. A thread we began is still never touched.
- ***Always* opens the dialog of that rule, filled in**, and writes nothing until the member confirms it there: on any email, the address or the domain, in the mailbox the conversation arrived in, giving the step that puts it away. The member sees what *Always* means before it holds, and may narrow it. Where a rule for that address already exists, the dialog opens it, with *Any email* and the step chosen over what it said. The dialog of a rule offers *Any email* first in *When*, beside *A conversation starts*, *They reply* and *It stays in a step*; a new rule written in full still starts on a conversation that starts.

## Alternatives

- **Generalise the sorting line**, which is what this is: one more value of `on`, the column [0096](0096-a-sorting-line-may-answer-a-reply.md) added. Its conditions, its precedence, its operations, its dialog and its page are those of every line.
- **Have *Always* write two lines**, one on a thread that starts and one on a reply in every step. Rejected: two lines for one word of the member, which the page shows twice and Undo must take back together; and neither speaks of a thread that starts with an answer.
- **Have *Always* write its line at once**, as it did since [0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md). Rejected by the product owner: a line that now drops every email of a sender, in every conversation, is shown and confirmed before it holds.
- **Make every sender rule answer replies too.** Rejected: *what client.example starts goes to In our camp* would then move every conversation a client answers in, a solved one included; a member who wants that says so with this event.
- **A list of senders saras ignores**, a setting beside the rules. Rejected: it would be a second way to say what a line says, with its own page, and it could not give values.
- **Default every new sender rule to any email.** Rejected for now: the dialog says *When* at its top, and a rule that gives values or a step in progress means something else on every reply. *Always*, which only ever puts a conversation away, is where *any email* is plainly meant.

## Consequences

- Migration `0042-a-line-may-answer-any-email` admits `email` in `on_event`, and asks of such a line what it asks of a line on a thread that starts: no step, and something to speak of. A server of the version before reads such a line and asks it on no event: until the upgrade is over, *Always* written on the new version archives what is to sort now, and the fetches of the old one leave the sender's later emails where they land.
- `LineEvent` takes `email`; `SORTING.gives` asks the lines `eventsOf` a thread names (`rules/computations/rules.ts`), and `SORTING.when` keeps only that a thread we began is never spoken of. `repliedTo` reads the threads a batch joins when a line on any email holds for the mailbox, as for a line on a reply.
- The specification: `LineEvent` and the clauses of WriteSortingLine say it, with an example and two counterexamples; the fetches say a thread also moves where a line on any email speaks of it.
- The page of the rules, asked at the same time by the product owner, shows its three parts of [0102](0102-a-rule-that-names-who-wrote-is-a-sender-rule.md) as three tabs, *Sender rules*, *Sorting rules* and *Mailbox rules* (`#/rules`, `#/rules/sorting`, `#/rules/mailbox`), as the settings do, without repeating their title under the tab; a mailbox's page links to the third.
- The words: `rules.onEmail`, in every language. US-22 and US-28 say it.
- Nothing sweeps a line differently: retention, the end of a membership and the deletion of an organisation take lines as before. The demo and the seeds hold none on any email; the lines *Always* wrote before stay on a thread that starts, and a member who wants more clicks *Always* again or edits *When*.

## What would reverse it

Members who click *Always* and then miss what it put away: a sender whose follow-up in a live conversation they needed, archived without a word, often enough that *Always* should answer conversations that start only, and a sender who must be dropped everywhere be said in the dialog.
