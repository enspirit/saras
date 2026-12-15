# 0089 — A sorting line may speak of the subject

> **Adds to [0088](0088-the-senders-are-the-first-condition-of-a-sorting-line.md)** a second condition of a sorting line, and to [0081](0081-a-line-of-the-senders-gives-values-and-is-written-from-any-email.md) a third choice beside Reply.

## Context

A sorting line spoke of who began a thread and of nothing else ([0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md), [0088](0088-the-senders-are-the-first-condition-of-a-sorting-line.md)). The product owner, sorting a board, meets mail that a sender cannot tell apart: the invoices of a supplier who also writes about everything else, the out-of-office replies of anyone, the alerts of a service that sends them all from one address. What tells them is the subject, alone or with who wrote.

## Decision

- **A line names who began the thread, words of its subject, or both**, and one at least (`rules.speaksOfNothing`). Each condition it names must hold; one it does not name holds of every thread.
- **Words of a subject are looked for where a word of it starts**, so that *art* is not found in *Party* while *factur* is in *factures*; whatever its case and its accents, once what answers or forwards an email (`Re:`, `Fwd:`, `TR:`, `AW:`, `RE[2]:`…) is dropped, its spaces counted as one (`shared/rule.ts`, `subjectMeets`). No expression, no star: a member writes them from a button, as they write a pattern. They are kept as the comparison reads them, but for the accents: without their prefixes, in lower case.
- **The most precise line speaks, and nobody orders the lines**, as before: by who it speaks of first (an address, a domain, a glob, anyone), then with words of the subject before without, then for the mailbox before for all, the longer glob, the longer words, the older line. So *what says invoice is archived* and *what @client.example writes goes to our camp* live side by side, and the client's invoice goes to our camp; a line of both, `@client.example` and *invoice*, speaks before either.
- **A line is one per conditions and mailbox**: the key is who, the words and the mailbox.
- **A line of anyone is read for every thread**, where a line of a sender is found by its domain ([0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)). Applying the rule then reads every thread to sort of the mailboxes the member may use, not only those of the domains named.
- **An email offers a rule for its subject beside its Reply**, under *A rule for*, after its address and its domain: the dialog opens with the words of the subject, its prefixes dropped, and anyone; the member cuts what changes each time (a number, a date) and may name who too. The dialog has a choice *Anyone* beside the kinds of pattern, and a field *Subject has*, which may stay empty. The page of the sorting rules shows who and the words, in two columns.

## Alternatives

- **Generalise the sorting line**, which is what this is: the closest concept, whose table, precedence, operations and dialog speak of a thread already. A second table of subjects would hold the same columns of what is given and the same mailbox, the twin [0078](0078-what-a-member-writes-is-kept-in-one-table.md) undid.
- **A regular expression, or a glob, on the subject.** Rejected for now: a member writes a line from a button, while reading; words found where a word starts say what is asked, and an expression is what the kind `elo` of 0071 will be for.
- **Every word somewhere in the subject, in any order.** Tempting for *invoice 2026-118* against *2026-118 invoice*. Rejected: a line of two common words would meet far more than what it was written from. The words are found as they are written.
- **The subject before the sender in the precedence.** Rejected: a line of a known correspondent says more of a thread than words anyone may write, and *archive what says newsletter* must not take a client's mail that says it.
- **Words matched against the first email of the thread only, or against each email.** A rule speaks of a thread when it starts, which is its first email; the subject of an answer in it is not asked. It is what the sender already is.

- **Words found anywhere, inside a word too.** First written so; an independent review of the change found that a short line (*art*, *re*) would meet subjects that only hold the letters (*Party*, *report*). Words are found where a word starts, and may end inside one, so that a plural or a conjugated word still meets them.

## Consequences

- Migration `0037-a-sorting-line-may-speak-of-the-subject` makes the pattern optional, adds `subject`, asks one condition at least of a line, and keys a line by its conditions and mailbox. A server of the version before writes no line while an upgrade lasts (its statement names the key as it was), and reads the lines through the view `sender_lines`, which shows it only the lines of a sender alone: a line of a sender and words is not read as a line of the sender, and a line of anyone does not fail it. Writing a line is the one exception to the rule that a migration leaves the previous version of the server working: its statement asks for a key that no longer exists, which no index or view can give it, and it fails until the upgrade is over; it fetches, sorts, lists and applies as before.
- `SortingLineGiven` takes an optional `pattern` and `subject`; `SortingLine` says both, each or none. The refusal `rules.invalidSubject` says words that are nothing once their prefixes are dropped, or a page.
- The subject of a thread, which a rule reads, is the one of its first email, as who began it is (`emails/state/standing.ts`); it is a setting of the organisation once written in a line, as a pattern is, and no log names it ([0012](0012-the-server-logs-json-lines-and-never-what-it-protects.md)).
- Nothing sweeps a line differently: it goes with its organisation, and a line of a mailbox with that mailbox.
- The demo and the Backgrounds hold no line of a subject: the operations specify it on `test/base`.

## What would reverse it

Lines of words that sweep what they were not written for, often enough that members ask to see what a line would meet before saving it; or words members cannot write because what tells their mail is a shape (a number, a date) rather than words, which is when the kind `elo` comes.
