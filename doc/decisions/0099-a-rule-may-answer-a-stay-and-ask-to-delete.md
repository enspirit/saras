# 0099 — A rule may answer a stay, and a mailbox rule may ask to delete

> **Amended by [0132](0132-what-a-rule-deletes-saras-forgets.md)**: what a rule deletes is forgotten in saras once its mailbox put it in the bin.

> **Amended by [0126](0126-a-rule-answers-three-moments-of-a-conversation.md)**: a delay counts from when the conversation last had something, the later of the moment it came to its step and the moment its last email came.

> **Amended by [0100](0100-the-mailbox-follows-where-a-thread-stands.md)** before it was released: a line on a stay is a sorting rule only, and gives; *deleted* is one of three effects in the mailbox, said by cases, which may wait some days. What stays of this record: the stay, its days and how a thread is read once; and that deleted is the bin.

> **Adds to [0098](0098-a-mailbox-rule-is-a-line-on-a-move.md)** a fourth thing a line answers, a thread that stays in a step for some days, which a sorting rule and a mailbox rule both may; and a fourth thing a mailbox rule asks, to delete. A mailbox rule is from now on the line that asks its mailbox, whatever it answers.

## Context

The product owner named two rules an organisation should be able to write: *a thread marked Solved for more than 7 days moves to Archived*, and *archived newsletters are dropped from the mailbox, at once or after 3 days*. Neither could be written: every event a line answered was something that happens to a thread (it starts, they reply, it moves), none was time passing; and a mailbox rule could mark read, archive and put back, not delete.

## Decision

- **A line answers a stay**: `on` is `stay`. It names the steps the thread stands in (`standingIn`, by key or by kind, one at least) and for how many days (`afterDays`, 1 to 365). It speaks of the threads any line does, by their first email, and may ask values the thread has (`having`), as a line on a move.
- **It is a sorting rule or a mailbox rule**, by what it does: it gives (`gives`, any step, values where a member gave none), or it asks its mailbox (`asks`). So what tells the two kinds apart is no longer the event: a mailbox rule is the line that has `asks`.
- **Of the sorting lines due a thread meets, the most precise speaks**, as when a thread starts; **every mailbox line it meets asks**, as on a move.
- **Days are counted from when the thread came to the step**: `threads.stood_since`, which the trigger of 0098 sets at every move. Threads that stood somewhere before the upgrade count from the upgrade.
- **A line reads a thread once while it stands there**: when its day comes, or, for a line written or rewritten since the thread was last read, at the next look (`threads.stay_seen`, `sorting_lines.written_at`). So a rule written today answers at once the threads already past its delay, and a thread it did not speak of when its day came is not asked again because one of its values changed later.
- **The software answers them** (`ApplyStayRules`), on the clock, every minute, one server at a time, fifty threads at a look, no transaction held while a mailbox is asked. A mailbox that fails has its threads wait fifteen minutes; what the sorting rule gives the threads that ask no mailbox is given all the same.
- **A thread a sorting rule moves this way has moved**: the mailbox rules on a move answer it, and it stands in its new step since then.
- **Deleted is put in the bin**: `asks` may hold `delete`. IMAP moves the emails to the folder the server marks `\Trash`, from the folder watched and from the one it archives in, and does nothing where the server names none; Outlook moves them to Deleted Items; Gmail gives them the label `TRASH`. Nothing is expunged: the mailbox empties its bin as it does for its owner. A line asks one place only (deleted, archived or put back); where several lines disagree, deleted is said before archived, archived before put back.
- **In saras nothing is erased**: the thread stays where it stands, with its emails, until its retention.
- **The dialog is the same**: *When* offers the stay beside what each kind of rule answered already, with the steps and the days under it; *Only if* is made anew when what the rule answers changes, since a move and a stay have conditions of their own.

## Alternatives

- **Generalise the sorting line**, which is what this is: one more event, one column for the days, one for when a line was written. No table, no module, no family of operations: `WriteSortingLine` writes a line on a stay, and one clock operation reads them, beside the one that hands over moves.
- **A delay on a line on a move** (*moved to Archived, three days later…*). Rejected: it reads well for a mailbox rule, but a sorting rule has no move to delay, and the step a thread left is forgotten once its mailbox heard of the move. A stay says the same of both kinds, and *at once* remains a line on a move.
- **One operation for moves and stays.** Rejected: a move is owed to a mailbox and forgotten once handed over; a stay is read of every thread, gives in saras too, and keeps its own mark. They share what asks a mailbox (`changeOf`, `asked`).
- **A mark per line and thread**, to ask a thread again when its values change. Rejected for now: a table of its own, to say what two timestamps say for the rules asked.
- **Erase for good (expunge).** Rejected: a rule written too wide would lose mail beyond recall, and the bin gives the owner of the mailbox the days their host gives them.

## Consequences

- Migration `0041-a-rule-may-ask-the-mailbox`, not released yet, also lets `on_event` be `stay` and `asks` hold `delete`, adds `after_days` and `written_at` to `sorting_lines`, `after_days` and whether a line asks to its key, `stood_since` and `stay_seen` to `threads`, both kept by the trigger `thread_owes_its_mailbox`.
- `inTheMailbox` reads `asks`. `rules.invalidDays` refuses days that are not a whole number from 1 to 365, and days said by another line.
- What the lines due say of a thread is `rules/computations/stay-lines.ts`, a table of cases; which threads are due is `emails/state/staying.ts`.
- The log says `stay-rules.done` with numbers: a mailbox, how many threads, how many were given something.
- The mailbox of the stack has a `Trash` folder.
- What sweeps a sorting line sweeps a line on a stay; `stood_since` and `stay_seen` go with the thread.

## What would reverse it

Mail deleted that its owner wanted: then `delete` asks a confirmation when the rule is written, with how many conversations it would answer today, or leaves. Or rules that must wait on something else than days in a step (no reply for a week, a date an attribute holds): then what a line waits for becomes its own notion, and `afterDays` one case of it.
