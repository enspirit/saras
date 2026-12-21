# 0132 — What a rule deletes, saras forgets

> **Amends [0100](0100-the-mailbox-follows-where-a-thread-stands.md)** and **[0099](0099-a-rule-may-answer-a-stay-and-ask-to-delete.md)**, which said that nothing is erased in saras when a case deletes.

## Context

A case of *Deleted when* puts the emails of a conversation in the bin of its mailbox ([0100](0100-the-mailbox-follows-where-a-thread-stands.md)). saras kept the conversation all the same, with its emails, until its retention ([0099](0099-a-rule-may-answer-a-stay-and-ask-to-delete.md)): a newsletter dropped from the mailbox after three days stayed in *Set aside*, and the conversations an organisation wanted gone piled up where nobody looks. The product owner asked that a conversation a rule deletes in its mailbox be deleted from saras as well. Keeping less of a mail is also what saras promises.

## Decision

**Once its mailbox put the emails of a conversation in the bin, as its cases want, saras forgets the conversation**, with all it held: its emails, received and sent, its values, its title, the proposals and drafts written for it, and the files that waited with them.

- **It is forgotten once its mailbox shows it put the emails in the bin**, in the same look of `ApplyMailboxRules`, and only then: an IMAP or Outlook mailbox says where each message it moved landed, and one of them must have landed in its bin; Gmail says nothing it moved, gives `TRASH` in one call to those it still holds, and is taken at its word. A mailbox saras may not change, one that failed, an IMAP mailbox that names no bin ([0099](0099-a-rule-may-answer-a-stay-and-ask-to-delete.md)), and one whose emails are no longer where saras left them, because their owner moved them by hand, have nothing deleted: saras keeps the conversation.
- **Not one that changed while its mailbox was told**: it is still to tell, and the next look says what is wanted of it. What is in the bin is never taken out; a conversation that no longer wants the bin is kept.
- **Not while a reply of it is leaving**: it is looked at again once the reply left, and forgotten then, as [ErasePastRetention](../../tests/operations/specification/emails/operations/ErasePastRetention.yml) leaves a reply that is leaving as it was written.
- **A reply that comes later starts the conversation anew**: it has no thread left to join, and lands where the rules on a conversation that starts put it. It stays in the folder watched: what joins a forgotten conversation is no longer put in the bin with it.
- **Nothing is erased in the mailbox**, as before: its bin keeps the emails the days its host gives them, and an email its owner puts back in the folder watched may be fetched again, as a new one.
- The log says `mailbox-rules.forgotten`, with the mailbox and how many conversations, by numbers.

## Alternatives

- **Keep the conversation as a mark with no email** (its key, its step, what its mailbox was told), so that a reply that comes later joins it and goes to the bin too. Rejected: saras would keep, for each conversation deleted, what says it existed, and a reply that comes later is most often one a member wants to see; the rules on a conversation that starts sort it as any other.
- **Erase the content, keep the conversation**, as retention does. Rejected: the conversation would still stand in its step, empty, which is what was asked to go.
- **Forget the conversation as soon as its mailbox was told the bin**, whatever it moved. Rejected: an IMAP mailbox with no bin, or emails their owner had moved by hand, would leave the emails where they are and the conversation gone from saras.
- **A sweep of every conversation told the bin**, apart from telling. Rejected: it would also forget a conversation a member brought back after its emails were put in the bin, before this was built, which nothing then wants deleted.

## Consequences

- `forgotten` and `binned` in `rules/computations/mailbox-lines.ts` say when a conversation is forgotten, by what is wanted, what its mailbox was told and what it moved; `forgetBinned` in `emails/state/told.ts` forgets it. Its emails go with it by the keys of the schema (`threads` → `emails` → proposals, replies → files to send). No migration.
- A conversation deleted before this change, which is in the bin already, is forgotten the next time it has something to tell, if a case still wants it in the bin.
- US-29 says it; the specification of `ApplyMailboxRules` says it.

## What would reverse it

Members who look in saras for a conversation a rule deleted, and expect it there, rather than in the bin of their mailbox. Then saras keeps it until its retention, as before, or shows a bin of its own.
