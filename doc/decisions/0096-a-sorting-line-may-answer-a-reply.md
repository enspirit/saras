# 0096 — A sorting line may answer a reply

> **Superseded by [0126](0126-a-rule-answers-three-moments-of-a-conversation.md)**: a new email that joins a conversation brings it back to To sort from the steps a setting names, and no line answers it; a line is no sender rule nor sorting rule.

> **Adds to [0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)** a third event a rule is asked on, beside a thread that starts and a rule applied now, and to [0043](0043-nothing-sorts-an-email-but-a-member.md) a second thing a member may ask a rule to do.

## Context

A customer answers in a thread a member solved or archived. The mailbox shows the answer unread in its inbox; saras files it in Solved, where nobody looks, since a thread that receives an email stands where it stood (US-20). The product owner wants that answer back in **To sort**, from Solved and Archived, and to say so once rather than watch those boxes.

A sorting line answered one event: a thread that starts, at a fetch, or applied now to the threads to sort ([0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md)). It never moved a thread a member had put somewhere.

The product owner also wants the mailbox told of moves (mark read, archive). That is another kind of rule, with effects outside saras and handed over later; it shares the events, not the lines ([the design](https://claude.ai/artifact/EQZwx3esKNjgQyM7rJteNa)), and is not decided here.

## Decision

- **A sorting line answers a thread that starts, or a reply**: `on` is `start`, for every line kept, or `reply`. A reply is an email of theirs that joins a thread saras kept before the batch it arrives in: not one the mailbox sent, nor the copy it received of one it sent.
- **A line on a reply names the steps its thread stands in**, one at least, each by its key (`none`) or by its kind (`done`): a step added to a workflow of that kind is named already. A line on a thread that starts names none, since such a thread is to sort.
- **The same conditions, read of the reply**: who wrote it, the words of its subject, whether it is a newsletter. A line on a reply may name none of them: *every reply in Solved or Archived*.
- **The most precise line speaks**, as before, among the lines of the same event; a line on a reply may give any step, **To sort** included, and values as any line does.
- **A line on a reply moves a thread a member put there.** That is what the member who wrote it asked; the thread then says a rule put it there, and a member who moves it again makes it theirs. A value a member gave is still never changed.
- **A fetch asks it**, in the transaction that keeps the batch: of each thread, the newest reply of the batch. Writing a line on a reply moves nothing, since no reply arrives then; Undo takes back the line.
- **Each organisation writes its own**: none starts with a line on a reply. An onboarding that asks questions may write some later.

## Alternatives

- **Generalise the sorting line**, which is what this is: its table, its precedence, its operations, its dialog and its page speak of an email and of what a thread is given; only the event and the step differ, two columns.
- **A rule of its own kind, `replies`, beside `sorting`.** Rejected: it would be a second table of lines with the same conditions and the same `gives`, which `twin-tables` flags, and a second precedence to keep in step.
- **A setting of the organisation, *a reply brings a thread back*.** Rejected: it hardcodes one step and one answer, and the product owner asked for rules without hardcoding; some want Archived left alone, others a client's replies in our camp.
- **Do it in every organisation, as a default line.** Rejected by the product owner: each organisation writes its lines.
- **A table of events that lines read later.** Rejected for this rule: its effects are inside saras, and asked in the fetch's transaction they are never late. The table comes with the rules whose effects leave saras, which need it to wait for Undo.

## Consequences

- Migration `0040-a-sorting-line-may-answer-a-reply` adds `on_event` (`start` for every line kept) and `standing_in` to `sorting_lines`, asks steps exactly of a line on a reply, lets such a line name no other condition, and adds both to the key of a line. A server of the version before keeps working, but takes a line on a reply for a line on a thread that starts: one written while both run would give its step to every thread that starts at such a server's fetch. A line on a reply is written once the upgrade is over.
- `SortingLineGiven` takes an optional `on` and `standingIn`; `SortingLine` says both. `rules.invalidSteps` refuses steps where they do not belong. The rule is asked at a fetch through `keepArrived`, which knows no rule (`RulesAtFetch`, `rules/state/rules.ts`: `repliedTo`); nothing is read of the threads when no line of the mailbox answers a reply, and no log names a correspondent ([0012](0012-the-server-logs-json-lines-and-never-what-it-protects.md)).
- The dialog of a line asks *When*: a conversation starts, or they reply in one, then which steps. The page shows a column *When*.
- The fetches say that no thread moves but one a line on a reply speaks of; no Background holds such a line yet, and the integration test `a-reply-moves-its-thread` holds the fetch.
- US-20, US-21 and US-22 point to US-28, which says it.
- Nothing sweeps a line differently: retention, the end of a membership and the deletion of an organisation take lines as before. The demo and the seeds hold none on a reply.

## What would reverse it

Members who write a line on a reply and then miss what it moved: an answer that brings back a thread a colleague had just solved on purpose, often enough that a reply should only mark the thread, not move it.
