# 0090 — A sorting line may speak of newsletters

> **Adds to [0089](0089-a-sorting-line-may-speak-of-the-subject.md)** a third condition of a sorting line, and to [0081](0081-a-line-of-the-senders-gives-values-and-is-written-from-any-email.md) a fourth choice beside Reply.

## Context

The product owner wants every newsletter put in a step of its own, with a value of an attribute, without naming each sender: they are many, they change, and a sender who writes newsletters also writes mail that matters. A sorting line spoke of who began a thread and of words of its subject ([0088](0088-the-senders-are-the-first-condition-of-a-sorting-line.md), [0089](0089-a-sorting-line-may-speak-of-the-subject.md)); neither tells a newsletter. Its headers do, and a fetch keeps them with every email (`List-Unsubscribe`, `List-Id`, `Auto-Submitted`, `Precedence`), from IMAP, Gmail and Outlook alike.

## Decision

- **An email is a newsletter when its headers say how to unsubscribe or name its list** (`List-Unsubscribe`, RFC 2369; `List-Id`, RFC 2919): `isNewsletter` in `shared/rule.ts`. Reading an email says whether it is one (`newsletter`, ReadEmail).
- **A line may speak of newsletters only**, a third condition beside who and the words, and may name it alone: *every newsletter*. As each condition, it must hold where it is named and holds of every thread where it is not; a line is one per who, words, newsletters and mailbox.
- **The most precise line speaks**, as before: who first, then the words, then newsletters only before not, then the mailbox. So *what @partner.example writes goes to our camp* speaks before *every newsletter is ignored*, and the partner's newsletter goes to our camp unless a line of the partner's newsletters says otherwise.
- **A thread is a newsletter when its first email is**, as its sender and its subject are those of its first email.
- **An email that is a newsletter offers *Every newsletter* beside Reply**, under *A rule for*, after its address, its domain and its subject. The dialog has a check box *Newsletters only*, which needs no other condition; the page of the sorting rules shows it in the column of the subject.

## Alternatives

- **Generalise the sorting line**, which is what this is, for the reasons of 0089: its table, precedence, operations and dialog speak of a thread already.
- **A condition on any header, named by the member.** Rejected for now: a member writes a line from a button while reading, and knows newsletters, not headers. A header is what the kind `elo` of [0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md) will be for.
- **A wider test: `Precedence: bulk` or `list`, `Auto-Submitted`.** Rejected: they also mark out-of-office replies, delivery reports and the alerts of a service, which are not newsletters and which a member may want elsewhere. A list header is what a newsletter is required to carry by the large senders' rules (one-click unsubscribe), and little else carries it.
- **Ask the LLM whether an email is a newsletter.** Rejected: it would send every email that arrives to the model, for a fact its headers say, and the rule would no longer be the same at a fetch and applied now.
- **A column computed when the email is fetched.** Rejected for now: the headers are kept, the test is two fields, and a column would need a backfill of every email kept; it is a migration if the reading of the threads to sort becomes slow.

## Consequences

- Migration `0038-a-sorting-line-may-speak-of-newsletters` adds `newsletter` to `sorting_lines`, false for every line kept, asks one condition at least among the three, and adds it to the key of a line. The server of the version before writes no line while an upgrade lasts, as for 0089. It would also read a line of newsletters alone, written by the new server meanwhile, as a line of anyone, and give its values to every thread it applies it to. This is let be: an upgrade lasts the time a rolling deployment takes, and nobody writes the first line of newsletters during it; a second migration hiding the column would cost more than the risk.
- `SortingLineGiven` takes an optional `newsletter`, true when it is named; `SortingLine` says it always. The headers of the first email of a thread are read with it where a rule reads the thread (`emails/state/standing.ts`) and at a fetch (`rules/computations/started.ts`); no log names them ([0012](0012-the-server-logs-json-lines-and-never-what-it-protects.md)).
- Nothing sweeps a line differently. The demo and the Backgrounds hold no line of newsletters: the operations specify it on `test/base`.

## What would reverse it

Newsletters that carry no list header, often enough that members ask for them, or mail that carries one and is not a newsletter (the notifications of a tool members work with), often enough that a line of newsletters sweeps it; either is when the test widens or a member names the header.
