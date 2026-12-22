# 0142 — Getting started places conversations by who wrote last

## Context

An organisation that gets started ([0137](0137-an-organisation-is-furnished-from-what-bothers-its-founder.md)), or starts again ([0141](0141-an-organisation-is-reset-to-be-furnished-again.md)), arrives on a board where the sorting lines of its furnishing spoke: newsletters and what machines sent are put away. Everything a person wrote is to sort, in one column, whatever was read or answered in the mailbox long before saras met it. The first screen says little of whose turn it is, which is what the board is for.

The product owner asked for three rules applied then, and only then, for the first screen to be worth looking at: what is unread stays to sort; where we wrote last, the conversation is in their camp; where they did, in ours. They are not rules an organisation keeps afterwards.

## Decision

**A second rule, the welcome, places the conversations still to sort by who wrote last. It keeps nothing, and is applied only when asked: at the end of getting started.**

- **It is a rule** ([`rules.ts`](../../software/saras/src/domain/rules/computations/rules.ts)), as the sorting lines are ([0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md)): it speaks of a thread that stands in the source of the workflow, in which no reply was written, and here in which every email was read, whoever began it. It gives a step: their camp when the newest email is ours, ours otherwise.
- **It names no event but being applied now.** A thread that starts at a fetch is never asked it: what arrives afterwards is the sorting lines' alone, and a conversation stands where a member puts it, as before.
- **It is applied by ApplyRule**, by its kind, `welcome`. The browser asks for it once the sorting lines were applied: after the first fetch of the mailbox an administrator connects on the path, and at the end of the path after a reset.
- **A thread it moved says a rule put it there**, as any rule's does, and no line of the interface names that rule: nothing is to take back, and a member moves the thread as any other.

## Alternatives

- **Three sorting lines of the furnishing, forgotten afterwards.** A line cannot say read, nor who wrote last, and lines written to be deleted a moment later are seen by whoever opens the page of the rules meanwhile, and by the next fetch.
- **A new operation**, PlaceConversations. ApplyRule is the closest there is, and does exactly this for a rule: read the threads to sort, give what the rule gives, where nobody wrote since. A second kind is one entry in the table of the rules.
- **Do it in ApplyFurnishing or ResetOrganization.** At a first start no email is fetched yet when the furnishing is applied, and after a reset the sorting lines of the new furnishing must speak first.
- **Ask it of every thread that starts**, for good. The product owner does not want it: afterwards a conversation that arrives is to sort until somebody, or a line, says otherwise.

## Consequences

- `RULE_KINDS` has a second kind. A rule reads two facts more of a thread, whether one of its emails is unread and whether its newest is ours, by the way of [0080](0080-an-email-has-a-side-and-a-way-tells-ours-from-theirs.md).
- The specification of ApplyRule says the welcome and what it gives; `RuleNamed` names it. Any member may ask for it, as for the sorting lines: it moves only what is to sort, read and unanswered, in the mailboxes they may use.
- A mailbox whose emails saras fetched as unread gets nothing from it: all of it stays to sort, which is what unread means.
- After a reset, a conversation we answered is in their camp again by this rule, since a reset has the replies written before it count no more (0141).

## What would reverse this

Organisations that want it for every email that arrives: then it is no welcome but lines an organisation keeps, and a line learns to say read and who wrote last.
