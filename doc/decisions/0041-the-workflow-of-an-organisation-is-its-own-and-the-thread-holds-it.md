# 0041 — The workflow of an organisation is its own, and a thread holds where it stands

## Context

Where an email stands was one value on each email, out of four fixed ones: to reply, solved, answered, archive. Two things were wrong with it:

- The four were not a workflow. Solved and Archive were both "no reply needed", told apart only by name, and nothing could say "answered, and archived", or "waiting for the other side". Rules could give three of them; only a handed-over reply could give the fourth.
- A conversation has one state, not one per message. A reply marked its own email, so the other messages of the same thread kept their own state, and a new message in a thread that was answered came back as a stranger.

Organisations work differently. Some sort first and reply later; some work a thread from start to end; some will take a workflow nobody has thought of yet. The number and the names of the states, and how quickly a thread goes through them, are the organisation's to decide, so nothing of them is written into the server.

## Decision

- **The workflow of an organisation is the list of values of "Stands in"**, the attribute every organisation has. An administrator defines it: the values, their order, their colours and their labels. The boxes are these values, each with its count.
- **A value has a key and a label.** The key is a slug of the label, given when the value is created, and never changed afterward, so that the rules naming it keep working when its label changes. The label is what the organisation reads and may be renamed freely.
- **The server assumes no value.** It knows no role, no key and no wording. The one thing it decides without a rule is this: a thread the rule leaves undecided is in the **first** value of the workflow.
- **The rule of "Stands in" decides the value of a thread**, as Elo rules decide the other attributes. It is given the email as `_`, as today, and a `thread` field with:
  - the current key of the thread (empty when the thread is new);
  - whether a member has replied in it;
  - how many messages it holds.
  
  It returns a key of the workflow, or nothing. Saving a rule that names a key the workflow does not have is refused.
- **The rule runs on every event that touches a thread**: a fetched email, a reply handed over (sent or filed as a draft), and a sort again. A reply has no status of its own: a workflow whose rule has no branch for a reply leaves the thread where it was.
- **Onboarding offers starting workflows**, each a complete value list with its own rule, and the organisation takes one or writes its own:
  1. *To sort*, *In our camp*, *In their camp*, *Solved*, *Ignored*;
  2. *To sort*, *Reply needed*, *No reply needed*, *Replied*, *Ignored*;
  3. *To sort*, *Todo*, *Ongoing*, *Closed*, *Ignored*.
  
  They are data shipped with the server and translated for the interface. A starting workflow is copied into the organisation, and nothing of it is kept in the server afterward.
- **Members set a value by hand** with two buttons, in the words of the interface (the server sends codes):
  - **Send and mark as…** beside *Send* in the reply area: it sends, then sets the thread to the value chosen. Without a choice, *Send* runs the rule as a reply does.
  - **Mark as…** in the action row of the reading pane, and in the bar of a selection beside its moves: it sets the thread to the value chosen, with no reply.
  
  A value set by hand holds until the next event on the thread, when the rule runs again.
- **The state is on the thread.** A thread is the set of emails of one mailbox that one conversation links. It is found by the provider's thread (`thread_id`, Gmail and Microsoft Graph) when it gives one, and otherwise by the headers: the first of `References`, `In-Reply-To` and the email's own `Message-ID`. The thread holds one key and who set it.

## Alternatives

- **Four fixed statuses with a flag for archive.** Simpler. Rejected: it keeps the organisations' workflows out of reach, and the flag is a second axis that the next organisation will want as a third.
- **Generic roles on the values**, such as an *arrival* and a *replied* value that the application acts on directly, or five fixed keys that every workflow maps onto. Rejected: an administrator may take a workflow nobody has thought of, and the server would have to know its meaning. The rule can express all of it, with the thread's state as its input.
- **State per email, copied to the thread.** Rejected: two sources of truth, and a thread whose emails disagree is the bug being fixed.
- **Threads found only from the headers.** Rejected: Gmail and Microsoft give a thread, and their own grouping is what a member sees in their mail client.

## Consequences

- Migration: a new table of threads, each email pointing to its thread, and the status of each email moved to its thread: the value of the thread is that of its newest email. The values of "Stands in" are kept with a key, the four current values being given the keys they have today, so that their threads keep their values. The migration is numbered, and the previous server keeps working on the result until it is replaced.
- A thread is found from the headers of the emails kept. A message that arrives before the message it answers, with the first of the thread missing, starts a thread of its own; the two are joined only when the headers say so later, if at all. Accepted: a split thread is seen as two, never as one wrongly joined.
- Deleting a value that is in use sends its threads to the first value, as nobody's decision. The first value cannot be deleted, so there is always one.
- A rule runs on every event of a thread, so it must be cheap and must not call anything outside saras: it costs nothing, as the rules of the other attributes do.
- The operations of sorting, replying, boards, search and the selections are specified on the thread, and the suites of [`tests/operations`](../../tests/operations/) hold it.

## Sub-decisions, with the default taken

- **The labels of the starting workflows** are translated in each reader's language; the values an organisation adds or renames are its own text.
- **Who may change the workflow**: an administrator, as for every attribute.

## As built

- **The steps are the keys** of the values of "Stands in": `todo`, `none`, `sent`, `ignored`. The server keeps the key of the step a thread stands in (migration 0020); nothing translates it any more.
- **The rule sees the thread**: its step, whether a member replied since its newest email, and its message count. A fetched email is judged as an arrival, so it is never a reply.
- **A reply goes through the rule**: once a reply is recorded (sent, or filed as a draft), the rule of "Stands in" is applied to its thread, and the thread stands where the rule says. The default rule has a first branch for it. A rule that says nothing, or fails, leaves the thread where it stood.
- **Each step names its natural next steps** (`next`): they are the buttons of the reading pane and, for one box, of the selection bar. Every other step is in a "…" menu. *Send and mark as…* is one of those menus, beside Send.
- **Not yet:** the steps and their next steps are the default ones for every organisation. An organisation cannot define its own steps yet, nor edit their next steps, and the correction routes still take the keys of the default steps. This is the next part of step 3, with the presets of step 6.

## What would reverse it

- Members who need the same thread to be solved for them and open for someone else: then the state is per member for a personal mailbox, which the thread model allows; for a shared one it stays one value.
- Threads that split too often in practice, with a provider that gives no thread: then the headers are read more, or a member joins two threads by hand.
- A rule that cannot be written cheaply for a workflow that needs more than the thread's key, its reply and its message count: then the rule's input grows, with its type in the Elo types of the attributes.
