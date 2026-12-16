# 0098 — A mailbox rule is a line on a move

> **Amended by [0100](0100-the-mailbox-follows-where-a-thread-stands.md)** before it was released: the mailbox follows where a thread stands, by cases of three effects, and no line answers a move. What stays of this record: the effect leaves saras, after the time of Undo, through the provider's `change`; an IMAP mailbox names its archive folder; a Gmail mailbox needs the permission to be changed.

> **Added to by [0099](0099-a-rule-may-answer-a-stay-and-ask-to-delete.md)**: a line may also answer a stay, a mailbox rule is the line that asks its mailbox whatever it answers, and it may ask to delete.

> **Adds to [0096](0096-a-sorting-line-may-answer-a-reply.md)** a third thing a line answers, a thread that moves, and to [0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md) the first rule whose effect leaves saras.

## Context

The product owner sorts in saras and wants the mailbox to follow: what leaves **To sort** marked read there, what is solved or archived here archived there, what comes back put back. These are examples: an organisation says which moves ask what, *without hardcoding*.

A first build gave each mailbox three switches, one per effect, each tied to kinds of steps in the code. The product owner rejected it before it merged: three fixed answers are hardcoding with a checkbox, and a mailbox *mirroring* saras is the wrong picture. There are two kinds of rules, told apart by where they act: **sorting rules** act in saras, **mailbox rules** act in the original mailbox. Both are rules; they should be written the same way, and the screen must make the difference obvious.

What that build had right is kept: the writer for each kind of mailbox (IMAP, Microsoft Graph, Gmail), the trigger that notes what a thread owes its mailbox, the wait for Undo, and the permission Gmail needs.

## Decision

- **A mailbox rule is a line that answers a move**: `on` is `move`, beside `start` and `reply`. It names the steps a thread leaves (`standingIn`) and those it reaches (`reaching`), each by key or by kind, and any step where it names none.
- **The same conditions, read of the thread's first email**: who began it, words of its subject, whether it is a newsletter, the mailbox it holds for. A line on a move may name none: *every thread that reaches Solved*.
- **And the values the thread has**, which only a thread that moved can have: `having` names attributes of the organisation and, for each, values one of which the thread has when its move is handed over. The step is not one of them: the move says it.
- **The steps are conditions as the others are**: the dialog offers the steps left and the steps reached under *Only if*, there only when the rule names some.
- **It gives the thread nothing, and asks its mailbox**: `asks` holds one at least of `read`, `archive` and `back`, and not both of the last two.
- **Every line a move meets asks.** No line ranks before another, since they do not contradict: one marks read, another archives. Where two lines ask to archive and to put back, it is archived.
- **The move is the one the mailbox has not seen**: from the step it last knew the thread in to the step it stands in once the time of Undo has passed, whatever moved it (a member, a selection, a sorting rule at a fetch or applied now, a reply that left). A thread that comes back to the step the mailbox knew owes nothing. A thread a sorting rule starts elsewhere than **To sort** moved from **To sort**.
- **The software hands it over** (`ApplyMailboxRules`), on the clock, one server at a time, after the time a reply waits before it leaves, and never sooner than a while after the interface stops offering Undo (`UNDO_SECONDS`, which the toast and the server both read): the emails the thread held when it moved, found by their Message-ID. No transaction is held while a mailbox is asked. A mailbox that fails waits fifteen minutes and holds up no other; a move or a flag an IMAP server refuses is a failure, and nothing is said done that is not. An IMAP mailbox whose archive folder is gone has nothing changed and forgets the folder: its page asks for another, and it archives nothing meanwhile.
- **A mailbox says what it can do, not what is done.** An IMAP mailbox names the folder it archives in (`ChooseArchiveFolder`), and archives nothing until it does; Outlook has its own; Gmail takes the label of the folder watched off. Gmail lets saras change a mailbox only with `gmail.modify`, asked of everyone who connects, needed by none: where it was not granted, its mailbox rules wait and the page says where to grant it.
- **Each organisation writes its own**: none starts with a mailbox rule, and saras changes nothing in a mailbox until one is written.
- **Two lists on one page**, *Sorting rules — in saras* and *Mailbox rules — in your mailbox*, each with its button; the same table, the same dialog in three parts ([0097](0097-a-rule-is-written-when-only-if-then.md)). Only *When* (a conversation moves), two more conditions (the steps left and reached, the values it has) and *Then, in the mailbox* differ.

## Alternatives

- **Generalise the sorting line**, which is what this is. A mailbox rule works *as a sorting line does*: the same conditions, the same mailbox it holds for, the same right to write one for every mailbox, the same page and dialog. So it is one: `sorting_lines` takes two columns (`reaching`, `asks`) and a third event. The table and the operations keep their name, `sorting`, though not every line sorts any more; renaming them to *rule lines* is a sweep of its own, worth doing if a third kind of effect comes.
- **A table of mailbox rules of its own, with its own operations.** Rejected: the same columns but two, and `WriteMailboxRule`, `ForgetMailboxRule`, `ListMailboxRules` beside their twins, which `twins.ts` and `twin-tables` flag. The product owner asked not to end with two engines.
- **Three switches per mailbox.** Built, then rejected by the product owner: see Context.
- **A table of events, one row per move, that rules read later.** It is what [0096](0096-a-sorting-line-may-answer-a-reply.md) expected here. Rejected for now: a mailbox is owed the *net* move since it last heard, which three columns of the thread say (`owed_from`, `owed_since`, `owed_after`) and a trigger keeps, whatever statement moves the thread. A table of events would hold the moves Undo took back, need its own retention, and be collapsed to the same net move before anything is asked. It comes back if a rule must see each step of the way, or if moves are to be shown as a history.
- **Apply at once, without waiting for Undo.** Rejected: an email archived in the mailbox and put back two seconds later is two moves in the mailbox and a new number for the message each time.
- **React to other events in the mailbox** (a reply sent, an attribute set). Not asked: the product owner settled on moves. `on` takes another event when one is.

## Consequences

- Migration `0041-a-rule-may-ask-the-mailbox` lets `on_event` be `move`, adds `reaching`, `asks` and `having_json` to `sorting_lines`, `reaching` and `having_json` to the key of a line, asks `asks` exactly of a line on a move; adds `archive_folder` and `may_change` to `accounts` (`may_change` is null where a server of the version before connects a mailbox: its kind then says, through Google no), and `owed_from`, `owed_since`, `owed_after` to `threads` with the trigger `thread_owes_its_mailbox`. A server of the version before [0096](0096-a-sorting-line-may-answer-a-reply.md) takes any line for a line on a thread that starts: a mailbox rule is written once the upgrade is over.
- A migration that sets `threads.status` fires the trigger ([`HACKING.md`](../../HACKING.md)).
- `WriteSortingLine` takes `on: move`, `reaching` and `asks`, and then needs no `gives`; writing one moves nothing and has no Undo, since nothing is done yet. `rules.invalidAsks` refuses what a line may not ask, `rules.invalidHaving` values that are not of an attribute of the organisation. A sorting rule never reads a line on a move (`metBy` asks the event).
- What a move asks is `rules/computations/mailbox-lines.ts`, a table of cases; what a thread owes is `emails/state/owed.ts`; the provider's `change` does it (`tooling/mail/*/change.ts`) and says where each message is now, since a host numbers a message anew when it moves it.
- An organisation that keeps no line on a move has what its threads owe forgotten at each look, so that a rule written later acts on what moves next and not on a backlog.
- The log says `mailbox-rules.done` and `mailbox-rules.failed` with numbers: a mailbox, how many threads, how many messages moved ([0012](0012-the-server-logs-json-lines-and-never-what-it-protects.md)).
- **What sweeps a sorting line sweeps a mailbox rule**: it goes with its organisation, with its mailbox (`account_id`), and stays, written by nobody, when its member leaves. What a thread owes goes with the thread, at its retention.
- The mailbox of the stack has an `Archive` folder and takes `MOVE`; the mail host of the stack grants `gmail.modify`, or not (`unchanged-granted-to:`).
- The demo and the seeds hold no mailbox rule.

## What would reverse it

Members who cannot say what a rule did in their mailbox: emails "gone" from the inbox that a rule archived. Then a mailbox rule should leave a trace on the thread, as a sorting rule does, before more effects are added. Or a third kind of effect outside saras (a label, a forward) that does not fit `asks`: then the lines are renamed and what a line does becomes its own column of typed effects.
