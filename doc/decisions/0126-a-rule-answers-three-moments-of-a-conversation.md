# 0126 — A rule answers three moments of a conversation

> **Supersedes [0096](0096-a-sorting-line-may-answer-a-reply.md), [0102](0102-a-rule-that-names-who-wrote-is-a-sender-rule.md) and [0103](0103-a-rule-may-answer-any-email-of-theirs.md)**, and changes how [0099](0099-a-rule-may-answer-a-stay-and-ask-to-delete.md) and [0100](0100-the-mailbox-follows-where-a-thread-stands.md) count a delay: a line answers a conversation that starts, one somebody writes in again, or one that rests.

## Context

A sorting line answered four events: a conversation that starts ([0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)), a reply of theirs in the steps it names ([0096](0096-a-sorting-line-may-answer-a-reply.md)), a stay ([0099](0099-a-rule-may-answer-a-stay-and-ask-to-delete.md)), any email of theirs ([0103](0103-a-rule-may-answer-any-email-of-theirs.md)); and a case of the mailbox was a fifth shape ([0100](0100-the-mailbox-follows-where-a-thread-stands.md)). The page split the lines again by whether they name who wrote ([0102](0102-a-rule-that-names-who-wrote-is-a-sender-rule.md)). The product owner found it very unclear, with too many triggers, and named the three things rules are for, in practice:

1. **A new conversation is sorted** as it arrives, whoever writes: its step and its values. Newsletters tagged, unwanted senders dropped, a client or a priority marked, a conversation assigned.
2. **A new email in a conversation that stands in some steps**, all but those that drop it, brings it back to **To sort**.
3. **A conversation that rests**, no new email for some days, has something done: in saras, moved back to chase them or on to Archived; in the mailbox, archived or deleted.

Emails and replies written in saras itself are none of these: a member who writes has said where the conversation goes.

## Decision

**Rules answer three moments of a conversation: it starts, someone writes in it again, it rests.** The page shows them as three tabs, in that order.

- **It starts**: the lines on a conversation that starts (`on` is `start`), as before, with their conditions (who wrote, words of the subject, newsletters, the mailbox) and what they give (a step, values). They speak of every conversation a fetch starts, one whose first email answers an email saras does not hold included. A conversation a member began in saras is never one: it does not start at a fetch. Applied now, they read the conversations to sort, but those a member wrote in.
- **Someone writes in it again**: the lines on `write`. Each names the steps, by key or by kind, the conversation stands in, may speak of who wrote the email that joins it, words of the subject, newsletters, the mailbox, and gives a step and values, as any line: most often *back to To sort*. The most precise line the newest email of the conversation meets speaks. Any email a fetch brings counts, theirs and ours written in another mail client (read in the folder of what was sent), and nothing saras sent. It moves a conversation a member put there, and says so as a rule's.
- **It rests**: the lines on a stay (`stay`, which give, in saras) and the cases of *Archived when* and *Deleted when* (`in`, which act in the mailbox). Their delay counts from when the conversation last had something: the later of the moment it came to its step and the moment its last email came (`threads.came_at`). A case with no delay holds as soon as the conversation stands there, as before.
- **No line is a sender rule or a sorting rule any more**: *From* is one condition among the others, in one list. Beside Reply, the menu says *A rule for*, then the address, the domain, the subject, every newsletter.
- ***Always* writes a line on a conversation that starts**, filled in, in the dialog. Dropping a sender for good is that line giving **Archived**: what they write again in a conversation there stays there, unless a line on someone writing names **Archived**.
- **The page is one table per tab, of the same shape**: *When*, *Only if*, *Mailbox* (where the organisation has several, or a rule names one), *Then*, *Written by*, and *New rule* beside the title. The cases of the mailbox are rows of the tab *When a conversation rests*, among its lines; *New rule* there asks whether the rule moves the conversation in saras, or archives or deletes it in the mailbox.

## Alternatives

- **One setting of the organisation instead of lines**: the steps a conversation comes back to **To sort** from. Built first on the shared branch, never released, then rejected by the product owner on seeing it: a setting beside two lists of rules is one more shape to learn, and a team will want different conditions (a client's emails back to In our camp, the rest to sort). 
- **Keep the lines on a reply as they were.** Rejected: they spoke of their emails only, and of their author as who began the thread. A line on `write` asks the email that joins, whoever wrote it.
- **Keep *any email* for dropping a sender.** Rejected: it is a fourth event to explain, and a line on `write` that leaves **Archived** out says the same.
- **Count a rest from the last email only.** Rejected: a conversation solved today whose last email is a month old would be archived at once by *Solved for 7 days*. A move is something happening too.
- **Make the mailbox an action after a rest, done once**, instead of the state it follows ([0100](0100-the-mailbox-follows-where-a-thread-stands.md)). Rejected by the product owner: what saras archived is still put back when the conversation leaves **Archived**.

## Consequences

- Migration `0050-a-rule-answers-three-moments-of-a-conversation` admits `write`, turns the lines on a reply into lines on `write`, which keep their steps, conditions and what they give, and turns the lines on any email into lines on a conversation that starts, where no such line says the same already. A server of the version before reads the lines left as it did: until the upgrade is over, a reply moves nothing.
- A new organisation has no line on `write`: nothing comes back until a member writes one, as nothing is sorted at start until one is written. Starter rules, written as an organisation begins, are a choice of their own. An organisation that had lines on a reply finds them on `write`.
- `LineEvent` is `start`, `write`, `stay` or `in`. `RuleFamily` and `familyOf` go. `repliedTo` reads the lines for who wrote the emails a batch brings, and nothing more where none is on `write`; a fetch of the folder of what was sent asks it too, of the emails saras did not send. The rest of a line on a stay and of a case is counted from `GREATEST(stood_since, came_at)`.
- The specification: WriteSortingLine takes `write` and refuses `reply` and `email`; the fetches say what a line on `write` moves.
- The words: the tabs *When a conversation starts*, *When someone writes*, *When a conversation rests*; `rules.ruleFor`. The words of the two families, of `onEmail` and the intros of the page go. US-22, US-28 and the page of the rules say it.
- Nothing sweeps a line differently: retention, the end of a membership and the deletion of an organisation take lines as before. The demo and the seeds hold no line on a reply nor on any email, and none on `write` until they are flushed again.

## What would reverse it

Teams that write no line on `write` but the one back to sort, and never another, for long: the list is then a setting drawn as a list, and one switch would say it with less.
