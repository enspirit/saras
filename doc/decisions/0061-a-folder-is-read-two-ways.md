# 0061 — A folder is read two ways: forward from its mark, backward behind it

> **Amends [0042](0042-a-sent-reply-is-an-email-of-its-thread.md)**: of the Sent folder, a fetch no longer reads the headers of everything sent since the days the mailbox looks back. It reads Sent as it reads the watched folder, and looks back only when what is wanted of it may have changed.

> **Amended by [0065](0065-a-member-who-asks-reads-no-more-than-the-clock.md)**: a member who has the mailbox fetched no longer starts the reading backward again from the top; who manages it asks for that by name.

> **Accepted by the product owner**, and built. What is not done yet is said under *What is left*. How a fetch runs with this decision, step by step, with its diagrams: [fetching a mailbox](../6-fetching.md).

## Context

Every fetch asked the mailbox for its whole window, seven days unless said otherwise, of both folders it reads, and dropped what saras keeps already. Every ten minutes, for every mailbox:

- **Reached by its servers (IMAP)**: the identifiers of every message of the watched folder in the window; then, of the Sent folder, the headers of every message of the window that saras does not keep, which is nearly all of them. Each message is read whole, the bytes of its attached files included, to keep their names. Three connections.
- **At Microsoft**: the fifty most recent messages of the window, whole, each time.
- **At Google**: a list of identifiers, then one call per new message.

And two things were wrong, not slow:

- **At Google and Microsoft a fetch looked at the fifty most recent messages and stopped.** It told of none left, and no later fetch brought the older ones: a mailbox connected thirty days back, with four hundred emails, shows fifty.
- **A call refused in the middle lost the fetch.** What was read was dropped, and the next fetch started again from nothing. Google allows a mailbox a hundred whole messages a minute ([its quotas](https://developers.google.com/workspace/gmail/api/reference/quota)): a fetch that pages without counting would be refused, again and again.

Then saras statement by statement: the identifiers of every email kept of the folder read into memory, and three statements per email kept.

## Decision

**A folder is read two ways. Forward, from a mark: what entered it since, oldest first. Backward, behind a cursor: what it held before, most recent first, down to the days the mailbox looks back. A fetch brings in fifty emails at most, forward first.**

### What saras keeps of a folder

In the database, of a mailbox and a folder (`folder_marks`), so that every server reads the same and none remembers anything:

- **`mark`**: everything that entered the folder up to it is known. By what the host counts by.
- **`behind`**: what the folder holds before it, down to the window, is still to bring. Nothing, once it was all brought.
- **`whole_at`**: when the reading backward last started from the top.

And of the mailbox, since a host counts what it allows by mailbox and not by folder:

- **`accounts.fetch_after`**: until when its host is not to be asked. Nothing, when it may be asked now.

### The two ways

- **Connecting is reading backward from the top.** The first fetch of a folder sets its mark at the top, as the folder is now, and brings the fifty most recent emails. Its member sees those at once. The rest is left behind, and told (`toCome`).
- **What is left to come comes on its own.** A mailbox of which emails are left to come, behind its cursor or in a burst above its mark, keeps the time from which its host may be asked again (`fetch_after`), and is fetched again by the software at the first look of the clock after it: fifty more, and so on down to the window. Nobody waits for it. A new operation of the software, **FetchWhatIsLeft**, triggered by that state ([0027](0027-what-is-left-to-be-done-is-in-the-state.md)); where the clock is off, the software asks.
- **A fetch says when the host may be asked again.** One that brought in emails and left some to come says a minute later: a mailbox takes no more than fifty emails a minute from its host, which is half of what Google allows it. One that left nothing says nothing: the mailbox may be asked at once.
- **Afterwards a fetch reads forward.** What entered the folder since the mark, oldest first, fifty at most, and the mark moves to the last one brought. A burst of two hundred is four fetches, a minute apart, none skipped.
- **Forward first.** A fetch brings what is new before what is left behind: a member who just connected a mailbox still sees what arrives.
- **Fifty for the mailbox, not for each folder.** What entered the watched folder, then what is left behind of it, then what the mailbox sent: together, no more than fifty messages are read of a host in a fetch. And a list is bounded too: a window too large to list in a few pages is listed over several fetches.
- **A host that says stop is obeyed.** It is asked nothing more in that fetch, whether it refused a list or a message. What was read is kept and counted, the mark or the cursor stands where the reading went, and the rest is left for the next fetch: a fetch is no longer all or none. The mailbox is not to be asked until the time its host said (`Retry-After`), five minutes later where it said none and an hour at most whatever it said, and that it was told to wait is its last error.
- **A message a host fails to hand over is told, not waited for.** One that answers an error of its own in a batch, the host not saying stop, is passed: the mark moves, the fetch says how many were not handed over as its error, and logs the number. It is brought when the folder is read from its top again. Holding the mark for it would have a message that never comes hold a mailbox for ever.
- **Nothing the software does on its own asks a host before that time**: not FetchWhatIsLeft, not FetchEveryMailbox, not the fetch of a mailbox left to be fetched. Every server reads it in the database, so two of them do not spend a quota twice. **A member who asks is not held by the minute saras gives itself, and is by the host's stop**: the host is not called, and the member is told until when to wait.

### What a host counts by

| | Mark (forward) | Cursor (backward) |
| --- | --- | --- |
| IMAP | the last UID known, with the UID validity of the folder | a UID |
| Google, Microsoft | a time: the next reading asks from four hours before it | the time of the oldest email brought |

Over IMAP the UID is exact: a server gives them in order and never twice, and a message that enters the folder late, moved or filed by a rule, gets a new one above the mark. A UID validity that changed voids both: the folder is read backward from the top again. At Google and Microsoft the four hours cover a clock that differs and a message the host shows late.

### One protocol, three providers

**A provider says what a folder holds, then hands over what it is asked for.** Two steps, the same for both ways, and saras decides between them:

1. **List**: the identifiers of the messages after a mark, or before a cursor, each with where the mark or the cursor would stand once it is brought. Light: no message is read.
2. **Read**: these messages, whole, in one go.

Between the two, saras asks its database once which of the identifiers it keeps already, and has the first fifty it does not keep read. The mark or the cursor moves to the last one listed that is now known.

| | List | Read |
| --- | --- | --- |
| IMAP | one `SEARCH` by UID | one `FETCH` of their structure, then one of the messages that carry no file, whole, and one for each shape of those that do: their headers and their text, not the attached files |
| Google | `messages.list`, identifiers only, five hundred a page | one batch request of fifty, which Google counts as fifty calls |
| Microsoft | one page of five hundred, identifiers only, and a second from the mark when the first lies wholly before it | batch requests of twenty, which is what Graph takes in one: three for fifty |

A list is bounded as a read is. Backward, a fetch asks for four lists at most, and the cursor says where the next fetch goes on. Forward, IMAP gives the five hundred oldest and the mark stands at the last of them; Microsoft does the same, and a page full of what lies before the mark is followed by one asked from the mark on, so that a burst of more than five hundred emails behind the mark does not hold back what came after it; Google lists the most recent first, so a fetch follows four pages, and where more than that entered the label since its mark, the label is read backward from its top instead: the most recent first, none lost.

Each is one object of one interface (`Reader`, which a `MailProvider` gives for the time of a fetch), with a test of its own against a host that answers as the real one is documented to: the IMAP server of the tests behind a relay that counts its commands, and a stand-in of the Gmail and Graph APIs that counts the calls, and Google's quota units. The fetch knows the protocol and no host. And a test fetches a mailbox of each kind turn after turn, from its connection to a burst and to a host that says stop, and holds each turn to a number of calls, of units and of statements (`test/integration/a-mailbox-is-fetched-in-turns.test.ts`).

**No statement per email.** Which identifiers are kept, in one statement. The threads the emails join, in one; those they start, in one; the emails, in one. Which thread an email joins among those found is a pure decision, with a table of cases.

**One connection per fetch over IMAP**, for both folders.

**No byte of a file at fetch, over IMAP.** The structure of a message says the name, the type and the size of each file it carries, and that is all saras keeps of one. So a message that carries files is read by its parts: its headers, its text, and the images its text shows; it is put together again as its server holds it, each file empty, and read as any other message, so that what is kept of it is what reading it whole keeps. The messages that have the same parts are read in one command; a fetch takes the three most common shapes that way, and reads whole the messages of any other, those that carry less than 32 kB of files, and those of a structure it does not take (a message within a message). Five commands at most, whatever the number of messages. The size kept of a file is worked out from what it weighs in base64, to a few bytes. A file is read when a member opens it, as before.

### What the mailbox sent

**The Sent folder is read as the watched one is: forward from its mark, backward behind it.** One thing differs, which [0042](0042-a-sent-reply-is-an-email-of-its-thread.md) decided: of what the mailbox sent, saras keeps what joins a thread it holds, and nothing else. So the list of Sent says, with each identifier, what says its thread, and only what is wanted is read.

**What is wanted changes, and a mark does not look back.** A message that joined nothing when it was passed joins a thread that arrives later. Two things bring it:

- **An email arrives that starts a thread and answers something: what it answers is asked for by name.** A member wrote first, and is answered a week later. The emails of a fetch that start a thread name the messages they answer (`In-Reply-To`, `References`); the Sent folder is asked for those, in one question for the whole fetch, and what it finds is read as any message listed. Over IMAP it is one `SEARCH` of the `Message-ID` header; at Google one list by `rfc822msgid:`; at Microsoft one page by conversation. Nothing is read from the top, and nothing is asked per thread. More than twenty names in one fetch are not asked for: the folder is read from its top instead, as it is when its server cannot answer the question, which is logged by kind of mailbox.
- **The reading backward of Sent starts again from the top** when nothing is left behind of the watched folder any more, a mailbox having been connected: read alongside, a reply sent five days ago would be judged before the email it answers was brought. And **once a day, and when a member has the mailbox fetched**, as the watched folder does: what a server that searches a header badly did not find comes then.

Neither is needed for the ordinary case: they write, the member answers from a mail client, and the fetch that brings their email reads Sent after it.

Starting again is one list of what was sent in the window, with what says the thread of each: what every fetch read, once a day.

**Nothing more is kept than before.** What says the thread of a sent message is read to decide, for the time of the fetch, and written nowhere: not in the database, not in a log. A reply to an email of a folder saras does not watch joins no thread it holds, and is not kept.

### What a mark cannot see

Two things the wide window brought in without anybody deciding so:

1. **An email read, then marked unread again**, in a mailbox that fetches only what is unread: the natural way to hand saras an email there.
2. **An email that enters the watched folder late, with its old date**, at Google or Microsoft, where the mark is a time.

**Decided by the product owner: the reading backward starts again from the top**

- **once a day**, at the first fetch that finds it did not for a day;
- **when a member has the mailbox fetched** (FetchMailboxNow): whoever moved an email and does not see it has one thing to press;
- **at every fetch, of the watched folder of a mailbox that fetches only what is unread**: the host does the filtering, and lists the few messages that are unread.

And a third, of the Sent folder alone: **a message that was wanted by nothing when the mark passed it, and is now**. It is asked for by name when what answers it arrives, said above, and found by the reading backward besides. That a mailbox fetches only what is unread says nothing of Sent: what was sent is read whatever its flag.

**Starting again is a change of the state, and nothing else.** No schedule, no timer: a fetch that finds `whole_at` older than a day sets what is left `behind` at the top of the folder and `whole_at` at now, in the database, while it holds the mailbox; whichever server fetches first does, and each mailbox has its own day. What follows is the reading backward as it is after connecting: the identifiers of the window are listed, the database says once which are kept, and what is not is read. The Sent folder does the same and no more when it starts again.

It costs a list and one statement, and reads nothing where everything is kept. **Each time, saras logs how many emails it found that the mark should have brought**, as a number, by kind of mailbox, and nothing of the mail: zero for weeks is how a time for a mark is proven, and anything else says which host.

### A folder too large to list

A fetch lists two thousand messages of a folder at most, four lists of five hundred. Behind a cursor that is no limit: the next fetch goes on. Two folders are never listed further than this, and **each is told as the error of its mailbox** (`sync.folderTooLarge`), and logged by kind of mailbox, rather than fetched every minute for ever:

- **the folder watched of a mailbox that fetches only what is unread, holding more than two thousand unread emails** in the days it looks back: it is read from its top at every fetch, so nothing of it is said left behind, and the most recent are brought;
- **a label at Google that more than two thousand emails enter in the four hours a mark looks back**: it is read from its top, the most recent first, at the fetch that finds it: the mark moves to the top, and what is behind it is read backward as any folder's, within the days looked back, fifty a fetch. Nothing is dropped; the error stays until the next fetch finds the label within its limit.

Its member is told to fetch fewer days or to watch a smaller folder, which is what ends it.

### What does not change

- **Never further back than the days the mailbox looks back.**
- **A mailbox left to be fetched knows nothing of its folders.** Choosing its folder or what is fetched of it, renewing its credentials and changing its servers forget the marks: the fetch that follows is a first one.
- **One fetch at a time per mailbox**, held in the database.
- **No setting.** Four hours, a minute, five minutes and a day are constants of the code.

## Alternatives

- **One mark, the most recent fifty first, the mark waiting until nothing is left** (the first writing of this record). Rejected: a burst would hold the mark back, connecting and following would be one mechanism bent both ways, and at Google and Microsoft the older emails still never came.
- **The host's own record of changes** (the history of Gmail, the delta of Microsoft Graph) for a mark, exact as the UID is. Not now: each runs out after some days and needs the reading backward behind it all the same, and no stack talks to a real host to hold it. It is a change inside one provider: the protocol, and the text that holds the mark, are the same.
- **Read the headers at fetch, and the body when the email is opened.** Rejected: saras shows the email and writes proposals at fetch.
- **Read the Sent folder again from its top each time an email arrives that starts a thread and answers something** (how this record was first built). Replaced: any reply to a message saras does not hold sets it off, several times an hour in a busy mailbox, and over IMAP each time reads what says the thread of every message sent in the window. Asking for what is answered by name is one question; that it relies on how well an IMAP server searches a header is held by the reading from the top, once a day.
- **A search of the Sent folder per thread that starts.** Rejected: a call per thread.
- **An index of what was sent, kept in the database**: a keyed hash of each `Message-ID`, to match an answer with no call. Not now: saras would keep a trace of mail that is none of its business. It is what to do if IMAP servers answer the search badly.
- **Remember the headers of the Sent folder**, in memory or in a table. Rejected: in memory it is one server's, and in a table saras would keep the `Message-ID` of mail that is none of its business.
- **Bring everything left behind in one go when a mailbox is connected.** Rejected: it is what a host refuses.

## Consequences

- A fetch where nothing arrived is, over IMAP, one connection and two searches answered with nothing; at Google two lists; at Microsoft two pages of nothing.
- Connecting a mailbox thirty days back with four hundred emails shows fifty at once and the rest within eight minutes, whatever the host.
- `toCome` is true at Google and Microsoft too, where the host counts; where it only says that there is more, it says one.
- Nothing of this is told to a member but `toCome`. The marks are shown by the database alone, and the specification says them there (`(+)`).
- A member who asks for a fetch while the clock's is under way shares that one. Asking again starts from the top.
- The Background of the operations suite is fetched: its seed holds the marks of its mailbox.

## What is not known, and how it is held

No stack talks to Google or Microsoft. That their lists filter and order as documented, that a batch is counted as its calls, that four hours are enough: each is an assumption until tried.

- The count logged when the reading backward starts again, above.
- **A protocol for the QA stack**, to run once per host with a real mailbox, in [`HACKING.md`](../../HACKING.md#a-mail-host-held-to-what-a-fetch-assumes-of-it): an arrival; a member writes first and is answered; an email moved in late; one marked unread again; a burst of more than fifty; a mailbox connected thirty days back.
- Until it was run for a host, the folders of that kind of mailbox start again from the top every hour, not every day: a constant of its provider (`proven`), changed when the protocol passed. An hour costs four lists at Google, twenty units of the six thousand a minute.

## What is left

- **The protocol was run for no host yet**: Google and Microsoft are read from the top every hour.

## What would reverse it

A host whose UIDs cannot be trusted to grow, or the count above that does not stay at zero: then the host's record of changes is the next step, inside its provider, not a wider window.
