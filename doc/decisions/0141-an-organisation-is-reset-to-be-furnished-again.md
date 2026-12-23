# 0141 — An organisation is reset to be furnished again

## Context

An organisation is furnished from what bothers its founder ([0137](0137-an-organisation-is-furnished-from-what-bothers-its-founder.md)): a workflow, attributes, rules, a board, replies, applied by ApplyFurnishing before the first email is fetched. ApplyFurnishing adds and never takes away, so asking the question a second time (the page of the attributes led back to it: *Propose a board again*) piled a second furnishing on the first: the attributes of both, the lines of both, a board more, and conversations that stayed where the first rules had put them.

The product owner did not want that experience, nor its place: an administrator who wants another start wants the organisation wiped, its mailboxes aside, the question asked again, and every conversation sorted by the rules installed then.

## Decision

**An administrator resets the organisation, by one operation, ResetOrganization: it is then as one that starts, with the members, the mailboxes and the mail it has.**

- **What its members set up goes**: its own attributes and the colours it gave the steps, its sorting lines, its boards, shared or a member's own, its prompts. It has the general prompt again, as CreateOrganization gives it, and the workflow an organisation starts with.
- **Every mailbox is sorted again, those its administrator does not see too.** A reset puts the conversations of every member back to sort. What the administrator has applied while the organisation is just furnished ([0143](0143-who-just-started-is-shown-the-way-to-the-configuration.md)), the rules then the welcome, is applied in every mailbox of the organisation, and tells them of theirs only: a member whose mailbox is personal does not find it unsorted, with nothing to tell them why.
- **What it holds of the world stays**: its members and their roles, its mailboxes, the folder each watches and what was fetched, the emails, what was written and sent, the drafts, the key and the model of its AI and when the AI writes. Nothing is fetched again: a mailbox is asked nothing, and no quota of a mail host is spent. Nor is anything moved there: an email saras had archived in its mailbox for a case stays archived, and saras no longer counts it as archived by itself, or it would put it back once the cases are gone ([decision 0100](0100-the-mailbox-follows-where-a-thread-stands.md)).
- **Its conversations start again**, every one of them, as the product owner asked. None holds a value, nor says a rule put it where it stands: each is to sort, wherever a member or a rule had put it. A reply written in one is a member's word that a rule does not undo ([0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)); a reset takes that word back, so a thread keeps the moment it started again, and only what is written after it holds a rule off. A conversation we began is to sort too, and no line speaks of it, as before.
- **It is asked as the deletion of the organisation is**: in Settings → Organisation, with the password and the name typed, then a confirmation. It cannot be undone.
- **The browser then asks what bothers again**, and the path ends as it does with a mailbox that watches a folder: ApplyFurnishing, then ApplyRule for the sorting lines and for the welcome ([0142](0142-getting-started-places-conversations-by-who-wrote-last.md)), then the board. The page of the attributes leads to the question no more.

## Alternatives

- **Generalise ApplyFurnishing**, the closest operation there is: a furnishing applied "afresh" would wipe and furnish in one transaction, and the organisation would never stand empty. But the wipe would then come at the end of the path, after the question and the proposal, and its confirmation at the start or in the middle of a proposal; and an administrator who only wants what was set up gone has no furnishing to give. What ApplyFurnishing does that a reset cannot is unchanged: it is applied to what a reset leaves.
- **Generalise DeleteOrganization**, the other neighbour: delete the organisation and make it again. It takes the members, the mailboxes and the mail with it: every mailbox connected again, every email fetched again, which a mail host counts, and every reply written lost.
- **Fetch the mail again** rather than put the conversations back: the same quota, for what one statement does on what is kept.
- **Leave where they stand the conversations we began or answered**, which no rule speaks of. What was built first. The product owner asked for all of them: a reset that keeps some of the old sorting is not one.
- **Tell a reset thread by its replies deleted**, with no column. What was written and sent would be lost for a change of rules.
- **Keep the question on the page of the attributes**, and have it wipe. A deletion of everything behind a link beside *New attribute* is not where one looks for it, nor where one expects it.

## Consequences

- One operation more in `settings`: its specification is `settings/operations/ResetOrganization.yml`. No table; one column, `threads.started_again`, by migration 0054, null for every thread there is: a server of the version before neither reads nor writes it. It reads `OrganizationLeft`, what DeleteOrganization is given.
- What sweeps what it takes away: a board, a line and a prompt go by their own statement for a whole organisation; a prompt that goes leaves what was written with it, which names it no more, as DeletePrompt does. The order a member gave their boards names boards that are gone, as after DeleteBoard.
- Every conversation a member had sorted is to sort again, and the rules installed next say where it goes. That is what was asked, and what is lost of a member's sorting. One we began or answered is then placed by who wrote last ([0142](0142-getting-started-places-conversations-by-who-wrote-last.md)).
- An administrator who resets and leaves the question unanswered has an organisation with nothing set up, as one that starts. *Start over* and *Configuration* are on the path.
- [0136](0136-a-sorting-line-may-speak-of-what-a-person-wrote.md) says an organisation furnished before asks for a board to be proposed again to have its line on what a person wrote: it writes the line, or resets.

## What would reverse this

Administrators who reset to change one thing, and lose what they wanted to keep: then what is wanted is a furnishing applied to part of the organisation, which is what would reverse 0137 too.
