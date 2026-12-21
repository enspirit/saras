# 0100 — The mailbox follows where a thread stands

> **Amended by [0132](0132-what-a-rule-deletes-saras-forgets.md)**: once its mailbox put the emails of a thread in the bin, saras forgets the thread; it no longer keeps it until its retention.

> **Amended by [0126](0126-a-rule-answers-three-moments-of-a-conversation.md)**: a delay counts from when the conversation last had something, the later of the moment it came to its step and the moment its last email came.

> **Amended by [0112](0112-a-member-reads-an-email-and-its-mailbox-is-told.md)**: no case marks read any more. A member reading an email marks it read, in saras and in its mailbox; *Archived when* and *Deleted when* stay as decided here.

> **Amends [0098](0098-a-mailbox-rule-is-a-line-on-a-move.md) and [0099](0099-a-rule-may-answer-a-stay-and-ask-to-delete.md)**: what happens in the mailbox is no longer a list of rules on moves and stays that ask it something. It is three settings, *marked read when*, *archived when*, *deleted when*, each said by cases, and a case is a state of the thread. Nothing of 0098 was released: a line on a move, the steps it reaches, what a line asks and *put back* are gone. Sorting rules are as 0096 and 0099 left them.

## Context

The mailbox rules of 0098 were written as the sorting rules are: *when a conversation moves from these steps to those, its emails are archived*. Tried, they read badly. Five rules said what three sentences say; *put back* had to be written as the mirror of every rule that archives, and forgotten, left mail archived for a thread back to sort; two rules could cover the same move without the page saying so; and a rule on a move said nothing of the threads already there when it was written. The product owner's examples were states all along: *read once out of To sort*, *archived when Solved or Archived*, *a newsletter archived for three days is deleted*.

Sorting is about what happens: a thread starts, they reply, it has stayed. The mailbox is about how things are: while the thread stands there, its emails are so. The two are not the same shape, and the page showed them as one.

## Decision

**The mailbox follows where a thread stands in saras.** An organisation says when the emails of a thread are marked read, archived, deleted; saras tells the mailbox each time what it wants changes.

- **Three effects, each with its cases**: `read`, `archive`, `delete`. A case is a sorting line whose `on` is `in`, with one `effect`. It names the steps the thread stands in (`standingIn`, by key or by kind, one at least), optionally for how many days at least (`afterDays`), and has the conditions of any line: who began the thread, words of its subject, newsletters, one mailbox, and the values the thread has (`having`). It gives nothing.
- **Cases are joined by "or"**: an effect is wanted when one of its cases holds. They do not rank, and two that overlap do no harm. An effect with no case never holds: an organisation starts with none, and until it writes one saras changes nothing in a mailbox.
- **Deleted wins over archived**, and is the bin of the mailbox, as in 0099: nothing is expunged, and nothing is erased in saras.
- **saras remembers what it last told the mailbox** of each thread: `threads.told_read`, `told_place` (`archive`, `bin` or neither), `told_at`. What it asks is the difference between what the cases want now and that. It never reads the mailbox to make it so: an email its owner moved by hand stays where they put it, until what is wanted changes again.
- **A thread has something to tell** (`threads.tell_since`) when its step or its values change, which a trigger notes whatever changed them; when it starts; when an email joins it, which is then told what its thread is, after any rule on a reply (0096) has moved it; when the delay of a case passes; when a case is written or taken away, or how the organisation or the mailbox archives changes. So a case written today holds for the threads already there.
- **The time of Undo is waited for**, as in 0098: a change is told once the interface no longer offers to take the move back. A thread back where the mailbox knew it has nothing to tell. A delay that passes waits no more.
- **Only what saras archived is put back**, in the folder watched, when no case wants it archived any more. An organisation may have it left where it is (`organizations.archive_one_way`, `ChoosePuttingBack`, a switch under *Archived when*). Read is never unmarked, and what is in the bin is never taken out.
- **The software tells them** (`ApplyMailboxRules`), on the clock, one server at a time, two hundred threads at a look, one connection to a mailbox for all it is asked, no transaction held meanwhile. A mailbox that fails has its threads wait fifteen minutes; one saras may not change is asked nothing; an IMAP mailbox that names no archive folder archives nothing until it names one, and then does.
- **The page shows two shapes**: the sorting rules, a list of rules on events, and *What becomes of the emails*, three settings that each list their cases, or say *Never*. A case is written in the dialog of a rule, without its *Then*: the effect is its title.

## Alternatives

- **Generalise the sorting line**, which is what this is: the same table, the same operations (`WriteSortingLine`, `ForgetSortingLine`, `ListSortingLines`), the same conditions and the same dialog. A case is a line with an effect instead of what it gives. No table, no module; one operation more, for the switch, beside those that choose the other settings of an organisation.
- **Keep the rules on moves of 0098**, and add what was missing: a notice of overlaps, an automatic mirror for *put back*, a button to apply a rule to what is already there. Rejected: three patches for what a state says by itself.
- **Three switches per organisation or per mailbox** (*mark read when sorted*, *archive when solved*, …). Rejected before 0098 and still: the steps and the conditions are the organisation's to say, not the code's.
- **One setting per effect holding its cases as one document** (a JSON column). Rejected: a case has the conditions of a line, a mailbox of its own and a writer; a member manages the cases of their mailbox and an administrator those of every mailbox, as for any line.
- **Enforce the state**: read the mailbox, and put right what differs. Rejected: saras would undo what the owner of a mailbox does there by hand, and would need to read flags and folders it has no other use for. It says a change, once.
- **Keep the step the mailbox last knew** (`owed_from`, 0098) rather than what it was told. Rejected: with delays and values, the step does not say what was asked; what was told does, whatever led to it.

## Consequences

- Migration `0041-a-rule-may-ask-the-mailbox`, not released yet, is rewritten: `on_event` may be `in`; `sorting_lines.effect`; `after_days` is optional for a case; `reaching` and `asks` never existed. `threads.told_read`, `told_place`, `told_at`, `tell_since`, `tell_after` replace `owed_from`, `owed_since`, `owed_after`; the trigger is `thread_changed_for_its_mailbox`, on the step and on the values. `organizations.archive_one_way`. Threads kept before the upgrade have nothing to tell until a case is written.
- `inTheMailbox` reads `on`. `rules.invalidEffect` refuses a case without one of the three effects, and an effect on any other line.
- What the cases want and what is asked for it are `rules/computations/mailbox-lines.ts`, two tables of cases (`wantedBy`, `toTell`); which threads are to tell is `emails/state/told.ts`.
- `ApplyStayRules` gives in saras only: a thread it moves has something to tell its mailbox, as any that moves.
- `Organization.putsBack` is told to every member; `ChoosePuttingBack` is an administrator's.
- The log says `mailbox-rules.done` and `mailbox-rules.failed` with numbers, as before.
- What sweeps a sorting line sweeps a case; what a mailbox was told goes with the thread.
- Not built: the count of conversations a case holds for today, in its dialog, and what a conversation says of its own mailbox (*archived, because it stands in Solved*). A state can be counted and explained, which a move could not; neither is needed for the settings to work.

## What would reverse it

An effect that is truly about an event and not a state: *forward it when it arrives*, *label it when they reply*. Then the mailbox needs rules on events again, beside these, and the page a third shape. Or owners who expect saras to keep their mailbox so against what they do there by hand: then it reads the mailbox, and this becomes enforcement.
