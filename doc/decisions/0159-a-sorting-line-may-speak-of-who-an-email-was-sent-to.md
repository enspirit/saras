# 0159 — A sorting line may speak of who an email was sent to

> **Adds to [0088](0088-the-senders-are-the-first-condition-of-a-sorting-line.md)** one more condition of a sorting line.

## Context

The product owner is of several groups, `security@` one organisation, `sales@` another, whose mail arrives in their own mailbox. It needs a treatment of its own, whoever wrote it and whatever its subject. No line can say it: a line speaks of who wrote, words of the subject, what kind of email it is, or the mailbox, and the mailbox is the same as for the rest.

## Decision

- **A line may speak of who an email was sent to**, `sentTo`: an address, everyone at a domain, or a glob of one domain, said, kept and compared as who wrote is ([0088](0088-the-senders-are-the-first-condition-of-a-sorting-line.md)). A line on a conversation that starts may name it alone.
- **To and Cc count alike**, and one address that meets it is enough: a group in Cc is a group that was written to.
- **Every line may say it**, on the three moments of a conversation and in the cases of the mailbox. Of someone writing again, the email that joins is read; elsewhere, the first email of the conversation, as for the other conditions.
- **It ranks after who wrote and before the words of the subject**: who it was sent to is an address too, more precise than words. A line of a sender still speaks before the line of a group; one that must hold for the group says both.
- **The dialog of a line offers it** as *Sent to*, with the choice *From* has; the page of the rules shows it, and finds a rule by it.

## Alternatives

- **Generalise the sorting line**, which is what this is: a column, no model.
- **To alone, or To and Cc as two conditions.** Who writes to a group and to a person puts either in Cc, and a member would have to write two rules, or miss mail without knowing.
- **The headers of the list** (`List-Id`, `Delivered-To`). They would tell a group written to in blind copy. But a mailbox read by its servers keeps of `List-Id` only that it was there, many groups set none, and a member knows the address of a group, not its identifier.
- **Several addresses in one condition**, as words of a subject may be ([0135](0135-the-words-of-a-subject-may-be-one-of-several.md)). The groups named are each to be treated apart, a rule each; a domain or a glob says several. It may come as it did for words.
- **Rank it first, before who wrote.** A line of a sender is the narrowest a member writes, and every line kept speaks as it did.

## Consequences

- Migration `0060-a-sorting-line-may-speak-of-who-an-email-was-sent-to` adds `sent_to` to `sorting_lines`, none for every line kept, counts it among what a line may name alone, and adds it to the key of a line. As for 0053, a server of the version before writes no line while the key changes under it; until it is upgraded it reads such a line as one of any recipient. The migration also has a line of files name them alone, which [0154](0154-a-sorting-line-may-forward-what-it-speaks-of.md) says and the constraint refused.
- Nothing more is kept of an email: To and Cc were. Emails kept before are read as the new ones, so a line saved applies at once to what is to sort.
- An email sent to a group in blind copy, or by a list that rewrites To, is not met.
- `WriteSortingLine.yml` and `ListSortingLines.yml` say it.

## What would reverse it

Groups written to in blind copy often enough that members ask why their rule missed an email: then the headers of the list, read beside To and Cc under the same condition.
