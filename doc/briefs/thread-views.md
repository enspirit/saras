# Brief: the thread views

For an agent starting from nothing but this file and the repository. It asks for the
interface of threads: a list with one line per conversation, and a reading pane that shows
the conversation. It is written against the branch `thread-workflow` at `fcca3fe`; start
from that branch (or from `main` once it is merged there), not from the branch this file
is on, whose base is older.

Read `CLAUDE.md` first: its rules hold here and are not repeated.

## What is already true (do not redo it)

Decision `doc/decisions/0041-…-the-thread-holds-it.md` and migrations 0017 to 0021:

- Every email belongs to one thread (`emails.thread_ref` → `threads`). A thread is the
  emails of **one mailbox** linked by one conversation; its key is computed by `threadKeyOf`
  (`src/domain/emails/computations/threads.ts`).
- Where a conversation stands is kept on the thread (`threads.status`), not on the email.
  The view `emails_standing` gives each email the status of its thread.
- The statuses are the five steps of `shared/workflow.ts`: To sort, To reply, Replied,
  Solved, Ignored (keys `sort`, `todo`, `sent`, `none`, `ignored`). **A thread is in one
  state at a time.**
- A member moves a thread by hand ("Mark as…", "Send and mark as…"); a rule may move it.
- `emails.in_reply_to` is kept; a reply sent from saras joins its thread.

What is missing is only what a member sees: `ListEmails` still answers one line per email
(`EmailSummary`), `ReadEmail` one email (`EmailWithItsReply`), and the pages
(`web/pages/emails.ts`, `reading.ts`, `replying.ts`) show them so. Two emails of one
conversation are two lines that move together, and nothing shows that they are one.

## The one rule about statuses

This brief says nothing about how a status changes, and the work must not either. Do not
add, remove or reword a step or a move; do not derive a status from who wrote last; do not
show a per-message status. The views show the status the thread has and offer the "Mark
as…" that exists. If a screen seems to need a new transition, stop and ask.

## What to build

Reference drawings (six artboards, page "Thread views"):
<https://claude.ai/artifact/RYrcKGz4C2obESC7VdFCGo#page-threads>. They are drawn with
literal colours and a `<select>` for the status; in the code, use the tokens, the
components and the existing "Mark as…" menu. Where a drawing and this text differ, this
text wins. The page "All screens" of the same canvas is older and wrong: ignore it.

### A. The list: one line per conversation

- A box lists threads, newest activity first. A line shows the correspondent, the subject,
  a snippet and the date **of the newest email of the thread**, and a discreet count
  ("4 messages") when the thread has more than one. A thread of one email looks exactly as
  an email does today.
- The counts beside the boxes count threads.
- Search finds a thread when any of its emails matches.
- A selection is a selection of threads: "Mark as…" on it is unchanged in effect, since
  the status was the thread's already.
- No line says who wrote last, and no mark tells one state from another beyond the box.

### B. The reading pane: the conversation

Opening a line opens the thread.

- Header: the subject, the status with "Mark as…", then one line: "Conversation of N
  messages in the shared mailbox contact@…" (or "in your mailbox"). For a thread of one
  email, the pane is what it is today, with no such line (drawing F).
- The messages, oldest first. The newest received email is open; the others are folded to
  one line (who, date, first words) and open on click or Enter.
- Two kinds of message, told apart by more than colour (a label, and the side they sit on):
  - an email received, as today (text, "as written", attachments, hosted images held);
  - a reply handed over from saras (`replies`, mode `sent`): "You" or the member's name,
    as `Reply.by` / `byName` give it, labelled "Sent from saras". A reply left in the
    drafts of the mailbox is not a message of the conversation.
- An email past retention keeps its line and says its text is no longer kept (drawing B:
  "Its text is no longer kept: erased after 90 days."). Never an empty bubble.
- The reply area stays at the bottom and answers the **newest received email**; it says so
  ("Your reply answers the latest message: Claire Dubois, today at 09:12."). It is shown
  only where the step is `replyable`, as today.
- When an older email is open (drawing C), a line under it says the reply area answers the
  latest one, and offers "Reply to this message instead", which points the reply area at
  that email. Proposals and replies stay attached to an email, as they are.

### C. Attributes

Attribute values are kept per email. In the thread, show those of the newest received
email, where the pane shows them today. Do not merge values across emails.

## Not in this work

Each is drawn or was discussed, and each is left out on purpose. Say so rather than
build half of it.

- **Our messages sent outside saras** (drawing E, the "Sent from the mailbox" bubble).
  saras does not read the Sent folder. It is a feature of its own, with its own decision.
- **Showing the conversation to the AI** (drawing D, the checkbox under the reply area).
  It changes what leaves for the model, which is a promise of the product: it needs a
  decision record and its own change. The AI keeps receiving what it receives today.
- **The gap line** ("The beginning of this conversation is not in saras").
- Boards and the kanban: leave them listing what they list, unless one line per email there
  becomes plainly wrong next to the boxes; then ask.
- A thread across mailboxes, merging or splitting threads by hand, a phone layout.

## How

Inspect before choosing names; the shapes below are a proposal, not a constraint.

1. **Observations.** `ListEmails` answers threads: either `EmailSummary` gains the thread
   and its number of messages and the state lists the newest email of each thread, or a
   new `ListThreads` replaces it. Prefer the first if it keeps boards and selections
   working unchanged. A new observation, `ReadThread`, gives the messages of the thread of
   an email a member may see: for each, enough to draw the folded line, plus what
   `ReadEmail` gives for the one that is open. `ReadEmail` stays, for opening another.
   Access is the mailbox's, as for an email: a thread never leaves its mailbox.
2. **Pure parts** in `src/domain/emails/computations/`, with a table of cases: the order
   of the messages (emails and sent replies interleaved by date), which one is open, which
   one the reply answers, what a folded line says, what an erased one says.
3. **State** in `src/domain/emails/state/`: the statements, and `state.yml` where the
   specification declares them. No migration is expected; if one is, it is additive.
4. **Specification** in `tests/operations/specification/emails/`: one file per observation,
   written with the change. The Background (`tests/operations/backgrounds/base.ts`) needs a
   thread of several emails with a reply sent from saras, one email past retention, and a
   thread of one: change it there and `emb run storage:test.rebuild`. The demo
   (`scripts/demo/setup.ts`) deserves one conversation too.
5. **Interface.** Shared types once in `shared/`. Pages call components; a new component
   (a folded message, a message of ours) goes in the design system with its entry in
   `doc/4-design.md`. Every word in `public/i18n/` in every language; use the word the
   interface already has for a thread, and one word only. Keyboard: the list and the folded
   messages are reachable and operable without a mouse; the open state is announced.
6. **Documents.** A user story in `doc/1-user-stories.md`; a decision record only if a
   real alternative was weighed (one list for threads versus a switch between emails and
   threads would be one: this brief chooses threads only, no switch).

Three changes, each green on its own, in this order: the list (A), the pane read-only
(B without "Reply to this message instead"), then the reply area's target.

## Guarantees to keep in sight

- No log line holds a subject, an address or a snippet: a thread is a number in a log.
- A member sees a thread only if they may see its mailbox; nothing crosses organisations.
- Erasing past retention applies to every email of a thread, one by one: a long
  conversation is not a reason to keep an old text.
- Nothing more is sent to the model than today.

## Done

`emb run lint` clean, `emb run test` passing, `emb run test:operations` passing (the
Background changes), and a look at the list and the pane in the demo at 1280 px and at
the narrowest width the interface supports, in English and in French. Say what was not
run. No pull request unless asked.
