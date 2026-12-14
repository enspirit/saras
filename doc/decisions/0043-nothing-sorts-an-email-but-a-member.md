# 0043 — Nothing sorts an email but a member

> **Partly superseded by [0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)**: a rule of the organisation sorts again, as [what would reverse it](#what-would-reverse-it) said it would: the senders, a table of lines, which gives a thread that starts where it stands, tells it as a rule's, and never undoes a member. No Elo yet, no editor, and nothing run on what is kept but the threads to sort, when a member applies the senders ([0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md)).
>
> **Partly supersedes [0011](0011-the-ai-does-not-sort.md)** and what [0009](0009-the-prompt-that-suits-follows-from-attributes.md) and [0014](0014-the-priority-is-an-attribute-of-the-organisation.md) say of rules: the AI still does not sort, and neither does a rule.

## Context

An attribute of the organisation was decided by nobody, or by a rule in Elo that an administrator wrote: where an email stands ("Stands in", whose default rule set automated mail aside), its priority, a topic. Around the rules grew an editor with its completion and its help, a way to try a rule on recent emails, a way to apply it again to emails already kept, a setting for automated mail (`TRIAGE_SKIP_AUTOMATED`, *set automated mail aside first*), and, for each value, who decided it and why.

With threads ([0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)) the rule of "Stands in" was given the thread, and ran on every event. Where a thread stood, and what an email was, had become the result of programs, which is hard to explain to who looks at a box, and a lot to carry for a tool that is not yet sure of its simple case.

## Decision

- **No attribute is decided by a rule.** An attribute is a choice among values, or a member; a member gives an email its value, one email at a time or several at once, and takes it away.
- **Nothing is set aside at fetch.** A newsletter starts a thread to sort, as any email does. A member solves or ignores it, alone or with the others ticked beside it.
- **Everything of the rules goes**: the Elo of an attribute and who decides it, the rule editor and its help, trying a rule and applying it again, the setting for automated mail, and what a value said of who gave it and why. A value is a value: `{ value }`.
- **Elo stays where it checks what is given** (`@enspirit/elo`), and in the specification of the operations, which is written in it.

## Alternatives

- **Keep the rules for the attributes, and remove them for "Stands in" alone.** Rejected for now: the editor, the trial and the second application are most of the weight, and they stay whole for one attribute as for all.
- **Keep the default rule for automated mail, without an editor.** Rejected: it is a move nobody made ([0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)), and the first thing a member asks of a thread that is not where they expect it.

## Consequences

- Migration `0017-emails-belong-to-a-thread` drops `attributes.decided_by`, `attributes.elo` and `organizations.skip_automated`, with the rules they held: they are not kept anywhere. Values that rules gave stay, as values.
- Gone: CheckRule, TryRule, ReadRuleWritingSkill, SortAgainByRule, SetAsideAutomatedFirst and their routes; `TRIAGE_SKIP_AUTOMATED`, which is ignored where it is still set; `decidedBy` and `elo`, which are not read where an interface loaded before this version still sends them.
- The few headers that tell automated mail (`List-Unsubscribe`, `List-Id`, `Auto-Submitted`, `Precedence`) are still kept of each email fetched, though nothing reads them: a rule that comes back can then tell the mail already fetched. They go with the email, and are no part of what is sent to the AI.
- Every email fetched is to sort, automated mail included: the box *To sort* of a busy mailbox is longer, and a selection is how it is emptied.
- No proposal is written for mail nobody sorted, so automated mail still does not reach the AI ([0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)).
- The demo and the Background of the operations suite give their values and their moves by hand, through the API.
- The page of the application no longer loads an editor; its content security policy is as strict as it was.

## What would reverse it

Organisations whose *To sort* fills faster than a member empties it, with mail a line of Elo would tell apart. Rules then come back as an addition to this model, and say so in the interface: a value or a move that a rule made is told as the rule's, a member's is never undone by one, and the first candidate is the smallest, automated mail set aside at fetch.
