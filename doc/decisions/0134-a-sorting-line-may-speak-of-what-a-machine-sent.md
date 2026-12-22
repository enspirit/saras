# 0134 — A sorting line may speak of what a machine sent

> **Adds to [0090](0090-a-sorting-line-may-speak-of-newsletters.md)** a fourth condition of a sorting line. Of 0090 it takes up the alternative *a wider test*, which was rejected as what a newsletter is, and makes it a condition of its own.

## Context

An organisation that starts is furnished with the type of an email ([0137](0137-an-organisation-is-furnished-from-what-bothers-its-founder.md)): from a person, newsletter, receipt, notification. The product owner wants the first board to arrive sorted: what nobody wrote by hand is put aside and says what it is. A line speaks of who began a thread, of words of its subject and of newsletters. Newsletters are told by their list headers; a ticket, a receipt, an alert of a tool or an absence carry none, come from as many senders as there are services, and a pattern names one domain.

A fetch keeps two more headers with every email, from IMAP, Gmail and Outlook alike: `Auto-Submitted` and `Precedence`. 0090 read them and left them out of what a newsletter is, rightly: they also mark what is no newsletter.

## Decision

- **A machine sent an email when** it says it was generated or answers by itself (`Auto-Submitted`, RFC 3834, anything but `no`), when it is sent in bulk (`Precedence: bulk`, `junk` or `list`), or when who it is from is an address nobody reads: `no-reply`, `noreply`, `do-not-reply`, `notification(s)`, `mailer-daemon`, `postmaster`, alone or followed by a separator. `isMachine`, in `shared/machine.ts`.
- **A line may speak only of what a machine sent**, a fourth condition beside who, the words and newsletters, which it may name alone. As each condition, it must hold where it is named and holds of every thread where it is not; a line is one per who, words, newsletters, machine and mailbox.
- **The most precise line speaks**, as before: who, then the words, then newsletters only, then what a machine sent only, then the mailbox. So a newsletter a machine sent is a newsletter first, and *receipts a machine sends*, which names words, speaks before *everything a machine sends*.
- **A thread is a machine's when its first email is**, as for each condition.
- **The dialog of a line offers the condition** *Sent by a machine*, and the page of the rules shows it as it shows newsletters. Reading an email does not say whether a machine sent it, and no button writes the rule from one: that is for when members ask.

## Alternatives

- **Generalise the sorting line**, which is what this is: its table, precedence, operations and dialog speak of a thread already.
- **Widen what a newsletter is.** Rejected by 0090, and still: a member who archives newsletters does not mean the alerts of the tool they work with.
- **One condition, "what kind of sender", with newsletter and machine as its values.** A line of newsletters and a line of machines would then never both hold of one email, which is tidier; but the column `newsletter` is there, read by a server of the version before, and the two overlap in fact: most newsletters are sent in bulk. Two conditions and a precedence say what is true.
- **A condition on any header, named by the member.** As in 0090: a member knows a machine wrote, not which header says so.
- **Ask the LLM what an email is.** As in 0090: every email that arrives would go to the model, and a rule would no longer be the same at a fetch and applied now.
- **Tell receipts from notifications by a test of their own.** Nothing in the headers does. A furnishing tells them by words of the subject, with lines anybody can read and change.

## Consequences

- Migration `0052-a-sorting-line-may-speak-of-what-a-machine-sent` adds `machine` to `sorting_lines`, false for every line kept, counts it among what a line on a conversation that starts may name alone, and adds it to the key of a line. As for 0038, a server of the version before cannot write a line while the key changes under it: it writes its lines once the upgrade is over.
- `SortingLineGiven` takes an optional `machine`, true when it is named; `SortingLine` says it always. The headers of the first email of a thread and its sender are read with it wherever a rule reads the thread: at a fetch, on someone writing again, on a rest, in a case of the mailbox. No log names them ([0012](0012-the-server-logs-json-lines-and-never-what-it-protects.md)).
- An email kept before these headers were, or sent from saras, has none: only its sender may say a machine sent it.
- Nothing sweeps a line differently. The demo and the Backgrounds hold no such line: the operations specify it on `test/base`, and `test/integration/a-line-speaks-of-machines.test.ts` holds it through a fetch.

## What would reverse it

People who write from an address a machine would use, or tools that send by hand-written-looking addresses with no header, often enough that the line sweeps what matters or misses what does not: then the test narrows to the headers, or a member names the senders, which a pattern already does.
