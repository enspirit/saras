# 0071 — A rule gives a thread its values when something happens to it

> **Renamed by [0088](0088-the-senders-are-the-first-condition-of-a-sorting-line.md)**: the senders are the sorting lines, whose first condition is who wrote; what this record decides stands.
>
> **Built as far as its second step**: a sender is given a step, values of the attributes, or both, from any email or the page of the senders ([0081](0081-a-line-of-the-senders-gives-values-and-is-written-from-any-email.md)). [In what order it is built](#in-what-order-it-is-built) says what is still to come, and what this record says of it is the design, not the code. Where the interface offers it is [0076](0076-what-is-said-of-a-sender-is-offered-beside-reply.md)'s to say.
>
> **Partly supersedes [0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md) and [0043](0043-nothing-sorts-an-email-but-a-member.md)**: a rule of the organisation sorts too, as 0043 said it would come back: as an addition, told as the rule's, and never against a member.

## Context

Since [0043](0043-nothing-sorts-an-email-but-a-member.md) every email fetched starts a thread to sort, and a member gives it everything it has. A newsletter is archived by hand each week, and the mail of a known customer is given its topic by hand each time.

What went with 0043 was not the idea of a rule but its shape: one Elo program per attribute, written by an administrator in an editor, run on every event of a thread, whose result nobody could explain while looking at a box. It also said what would bring rules back, and how.

The first need is the smallest: from the threads to sort, a member says that what this sender writes is archived, from now on. The needs that follow are known: other attributes given the same way, a list of addresses and domains, an expression in Elo for what a list cannot say, and one day something slow, asked of a service.

## Decision

### What a rule is

- **A rule is the organisation's, and is data**: when it is looked at (its events), and a kind, which says what it gives a thread, values by the key of their attribute. There are few of them, one per kind at first: an organisation does not collect rules.
- **"Stands in" is an attribute like the others** ([0044](0044-an-attribute-says-something-of-a-thread.md)), so a move is a value given: `gives: { status: 'ignored' }` archives, `gives: { status: 'ignored', 12: 'newsletter' }` archives and says the topic. Nothing in the engine knows a move from a value.
- **A kind is a pure function of what the thread is, facing the event**: it answers values, or nothing. A kind is added without the engine changing.
- **The first kind is `senders`, and it is a table**: each line a pattern, what it gives, and the mailbox it holds for, every mailbox of the organisation when it names none; one line per pattern and mailbox. A pattern is an address (`ann@client.example`), a domain (`@client.example`) or a glob of who writes at one (`no-reply*@client.example`), read without regard to case. It names one domain, written as it is after the `@`: no line speaks of every sender, nor of every domain that ends alike, and the lines an address may meet are found by its domain, in an index, however many the organisation keeps. The organisation has this rule from the start, as it has "Stands in": nobody creates it, and a member only adds a line to it, changes one or takes one away.
- **Of the lines that match, the most precise speaks**: an address before a domain, a domain before a glob; then a line for the mailbox before a line for all, the longer glob, the older line. Nobody orders the lines, and nobody has to know which one runs first.
- **The next kind is `elo`**: an expression given the same facts as `_`, which answers values or nothing.

### When it is looked at

- **An event is something that happens to a thread**: it starts (`started`), somebody else writes in it (`heard`), we answer in it (`answered`); or a member asks that a rule be applied now (`requested`, [0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md)). A rule names the events it is looked at on, and speaks on no other: nothing has it speak by itself. The senders name `started` and `requested`, and their condition is the same on both: the thread stands in the source of the workflow.
- **The rules are looked at in one order, the senders first, and the first that gives an attribute a value gives it**: a later rule gives the other attributes it names, and not that one.
- **A member's word is never undone by a rule.** A rule gives a value only where the thread has none, or has one a rule gave; for "Stands in", having none is standing to sort. On `started` this is always so. It is what will hold the events that come after. A reply written in a thread, kept, leaving or left, is such a word: the senders say nothing of that thread.
- **What a rule gave says so.** The thread keeps, for each attribute, which rule gave its value (`{ value, rule }`; of where it stands, `threads.status_rule`), and the interface tells it: *Archived by a rule*, with the way to the rule. A value a member gives after it is the member's, and says nothing of a rule.

### Sync and async

- **Whether a rule is sync or async follows from the kind of its condition**, and is not a setting: a kind that computes from what saras holds, in bounded time, is sync (`sender`, `elo` under its time limit); a kind that asks something outside is async.
- **Sync rules are looked at where the fetch places emails in threads** (`keepArrived`): the rules are read once for the batch, decided in memory, and the values are written by the statement that starts the threads. No statement per email ([0061](0061-a-folder-is-read-two-ways.md)), and a thread never shows to sort before its rule moved it. A fetch forward from a mark, backward, or from the top makes no difference: a thread already kept does not start again, so a rule is not applied twice. Nothing is asked of a thread that starts with an email that answers one saras does not hold: who began it is not known yet, and it may be us ([us and them](../7-us-and-them.md)); it is to sort.
- **Async rules will be work left in the state**, as proposals to write are: the fetch notes that a thread awaits a rule, and a job of the software, one server at a time, does it and notes it done. Running the sync rules the same way is then a choice of the same mechanism, not another one.

### Who writes one

- **A member adds a line from a thread they read, for the mailbox of that thread.** It is what they could do by hand each time. An administrator writes lines for every mailbox, and changes or removes any they see; a member, those of the mailboxes they may use. Nobody sees the line of a mailbox they may not use.
- **A rule changes nothing a member placed.** It applies at the next fetch, and now, when it is applied, to the threads that stand where it speaks: those to sort ([0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md), which replaced *a rule changes nothing that is kept*).

## In what order it is built

1. **A sender is archived from the threads to sort. Done.** The module `rules` ([WriteSortingLine](../../tests/operations/specification/rules/operations/WriteSortingLine.yml), which adds a line or replaces the one of its pattern and mailbox, [ForgetSortingLine](../../tests/operations/specification/rules/operations/ForgetSortingLine.yml) and [ListSortingLines](../../tests/operations/specification/rules/observations/ListSortingLines.yml), each specified), the table of the lines, the kind `senders`, the event `started`, the fetch that looks at it, the value that says a rule gave it, the entry *Always archive* on a thread to sort (this address, or everyone at its domain), one per step that puts a thread away ([0074](0074-a-step-says-what-it-is-to-the-workflow.md)), and a page of the senders where a line is removed.
2. **The table, then any attribute.** The page of the senders is where a line is written and changed: an address, a domain or a pattern of one, the mailbox, any step but the source; what is still to sort from a sender is moved with its line. *Built.* Then a line gives any value, not only a step, and is written from any email: *Built* ([0081](0081-a-line-of-the-senders-gives-values-and-is-written-from-any-email.md)).
3. **The other events**, `heard` and `answered`, which is when a member's word first meets a rule.
4. **The kind `elo`**: `src/tooling/elo.ts` as it was before 0043 (checked against the type of `_`, compiled once, run in a context of its own under a time limit), an expression that answers values or nothing, shown on the page of its attribute.
5. **Async**: the work left in the state, its job, and a first kind that needs it.

## Alternatives

- **One Elo expression per attribute, as before 0043.** Rejected as the model, kept as a kind: a list of senders is what most rules are, and a member adds to a list with a button where only an administrator writes a program. An expression on an attribute is a rule of kind `elo` that gives that attribute.
- **A condition that is the filter of a board** ([0057](0057-every-list-of-threads-is-a-board-said-by-its-definition.md)): "what this board would show is given these values". Tempting, the form and the trial exist. Rejected: a filter is SQL over what a member may see, its sender is a part of a name, and Elo could not be one of its kinds. A rule made from a board may still come, as a kind.
- **A pattern free on both sides of the `@`** (`*@*.client.example`, `*@*`), what was first built. Rejected by the product owner: one line could put away everything a mailbox receives, and every line had to be held against every address. With one domain per line, a line is found by the domain of the address.
- **A rule per sender**, what this record first proposed: each line has its own values and its own mailboxes, which is what a rule is. Rejected by the product owner: an organisation would hold hundreds of rules, to order and to read as a program, which is what makes the filters of a mail client unreadable. A sender is a line of one table.
- **The lines kept in the rule, as one value.** Rejected: two members who add a sender at once would undo each other, and a table of thousands of lines would be written whole for one. A line is a row.
- **Events kept in a table from the start, and every rule run from it by a job.** Rejected for now: a thread would show to sort, then leave, and the first slice would be a queue. The table comes with the first async kind, and the sync rules may move to it then.
- **Rules that also apply to what is kept, when written.** Rejected for what a member placed, which only a member moves, with a selection. It was first rejected for everything that is kept, as a write that moves hundreds of threads nobody looked at; [0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md) reversed that for the threads still to sort, which a rule is applied to when a member asks.

## Consequences

- A thread may be archived that no member saw. It is said on the thread, and the box of the archived threads is where it is found; no proposal is written for it, the AI being given only what stands in our camp ([0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)).
- A line of the senders keeps the address of a correspondent among the settings of the organisation, as the filter of a board does, and past the retention of the mail it was written from. No log names it: a rule is a number in a log ([0012](0012-the-server-logs-json-lines-and-never-what-it-protects.md)).
- A value of a thread is `{ value }` or `{ value, rule }`, the kind of the rule that gave it; where a thread stands needs the same of its step, a column beside it. A line removed leaves what it gave.
- A member can keep mail of a shared mailbox from the others' threads to sort. It is what archiving by hand does already, and the line is listed with who wrote it: the member who wrote it, or who replaced it last.
- A line may give a step of our camp. What its sender starts then stands there without a member having sorted it, and the AI is given it as it is given anything that stands there: a proposal may be written for mail nobody read. It is what the member asked of that sender, and the zero-retention clause holds as for any request ([0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)).
- The headers kept since 0043 that tell automated mail are what the kind `elo` reads first.
- The AI still does not sort ([0011](0011-the-ai-does-not-sort.md)). An async kind that asks the LLM would be a decision of its own.

## What would reverse it

- Members who cannot say why a thread stands where it does, with the rule named on it: then rules give values and no longer move, and "Stands in" is a member's alone again.
- Rules that are nearly all expressions: then the table of senders is a recipe of the kind `elo`, and the kinds go.
- A fetch slowed by its rules: then sync rules are run by the job of the async ones, and a thread to sort may leave a moment after it arrived.
