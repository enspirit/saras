# 0074 — A step says what it is to the workflow

## Context

A step of the workflow said three things of itself, each on its own: that it is the first (`FIRST_STEP`, its place in the list), whether a reply is written from it (`replyable`), and whether the path of a thread draws it (`shown`, [0058](0058-the-header-of-a-thread-draws-the-workflow-as-a-path.md)). The senders ([0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)) added a fourth, as literals: a line gives any step but `sort`, and the interface offers `ignored`.

Each of these is the same fact said again: what the step is to the workflow. *Archived* is not drawn on the path, takes no reply and is what a sender is given because it is where a thread is put away, not because it is called Archived. An organisation chooses the words of its workflow already ([0066](0066-an-organisation-chooses-the-words-of-its-workflow.md)), and will one day choose its steps: *Spam* and *Ignored* beside *Archived* are the first asked for. Nothing that is written against a key would know them.

## Decision

- **A step has a kind**, one of four (`shared/workflow.ts`):
  - `source`: where a thread starts, and stands until somebody speaks of it. *To sort.*
  - `active`: somebody's turn. *In our camp*, *In their camp.*
  - `done`: where a thread ends on the path. *Solved.*
  - `sink`: where a thread is put away, off the path. *Archived*; *Spam* or *Ignored*, the day they exist.
- **What a step allows follows from its kind, and from nothing else.** A reply is written from a source and from an active step (`replies`, [0068](0068-a-reply-is-written-from-to-sort-too.md)). The path draws every step but the sinks, which its menu holds (`onPath`). A thread starts in the source (`FIRST_STEP`). A rule gives any step but the source, where a thread nobody spoke of stands (`givenByRule`). `replyable` and `shown` are gone.
- **A workflow has one source.** Where a thread starts is not a choice a fetch makes.
- **The interface offers a sender what the sinks are**: from a conversation to sort, one group per sink, named after the move that leads to it (*Always archive*). A workflow with *Spam* offers *Always mark as spam* with no code of its own.
- **The server takes more than the interface offers**: a line may give *Solved* or *In our camp*, which a list of known customers will want. Only the source is refused.

## Alternatives

- **Flags, one per behaviour** (`replyable`, `shown`, `sink`…), what there was. Rejected: each new behaviour is a new flag on every step, and nothing says that two flags go together.
- **Two kinds only, source and sink**, the rest being "a step". Rejected: whether a reply is written tells *Solved* from *In our camp*, and would stay a flag.
- **The kind of a step chosen by the organisation.** Not now: the steps are the same for every organisation. The kind is what will let them differ.

## Consequences

- The specification still lists the keys a line may give (`Gives`, `rules/types.elo`): it reads no TypeScript. A step added is added there.
- A step is one line of `STEPS` and its words; nothing else names `ignored` but the moves of the workflow and the migrations.
- The path of a thread says `onPath` where it said `shown`, in the component too.

## What would reverse it

A step that is two kinds at once: a sink a reply is written from, say. Then what a kind allows is said per step again, and the kind is only its default.
