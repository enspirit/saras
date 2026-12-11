# Fetching a mailbox

How saras brings the emails of a connected mailbox in: who asks, what is known and what is kept, what it asks the mailbox, and what happens when a host refuses or fails. The why of the design is in [decision 0061](decisions/0061-a-folder-is-read-two-ways.md) (a folder is read two ways, forward from a mark and backward behind a cursor). The operations are specified in [`tests/operations/specification/mailboxes`](../tests/operations/specification/mailboxes/); the code is in [`software/saras/src/domain/mailboxes/`](../software/saras/src/domain/mailboxes/) and [`software/saras/src/tooling/mail/`](../software/saras/src/tooling/mail/).

The document has three parts. **The specification** says what a fetch is in the terms of [what a specification is](https://enspirit.dev/en/writings/what-is-a-specification/) (KAOS, read bottom-up): the agents, the essential state, the requirements, the operations, and what saras expects of the mail hosts, which it does not build. **Part 1** is the lifecycle of a mailbox: what happens when one is connected, and what happens every few minutes afterwards. **Part 2** is one fetch: its happy path, and its unhappy paths, with what saras recovers from on its own, what a member must do, and what cannot be recovered.

Operation names are the specification's. Where this document and the specification disagree, the gap is listed under [Gaps](#gaps) rather than settled here.

## The specification

### Agents

| Agent | Part in a fetch | Calls |
| --- | --- | --- |
| **Software** (`Software` in [`agents.yml`](../tests/operations/specification/agents.yml)) | Brings in every watched mailbox, and those left to come, on the server's clock, or when asked with its token. No session: no person is behind it | FetchEveryMailbox, FetchWhatIsLeft, FetchMailbox |
| **Member** who manages a mailbox | Connects it, chooses its folder, gives it access again, disconnects it, asks for a fetch, and has it read from the top | ConnectMailboxByServers, ConnectMailboxByHostSignIn, ChooseWatchedFolder, RenewMailboxCredentials, ChangeMailboxServers, DisconnectMailbox, FetchMailboxNow, FetchMailboxFromTheTop |
| **Server** | Performs every operation, on behalf of the member or the software. Several may share one database: what must happen once is done by one of them at a time | all of the above |
| **Mail host**, not built by saras: IMAP server, Gmail, Microsoft Graph | Holds the messages, lists them, hands them over, and says when to wait. Its expectations are [below](#expectations-of-the-mail-host) | none: it answers |

### State

What a fetch needs to know is essential state: each variable is in domain terms, controlled by one agent and monitored by others. How a host counts (a UID, a time) is accidental state, and is described separately, under [how a host counts](#how-a-host-counts).

| Essential state | In the database | Controlled by | Monitored by | What it says |
| --- | --- | --- | --- | --- |
| The watched folder | `accounts.folder` | Member (ChooseWatchedFolder) | Server | The one folder a fetch reads. Nothing is fetched before it is chosen |
| The window | `accounts.fetch_days`, `unread_only` | Member (ChooseWatchedFolder) | Server | How far back, and whether only what is unread. `SYNC_DAYS` (7) until chosen, never past `RETENTION_DAYS` (30) |
| The mark of a folder | `folder_marks.mark` | Server | Host | Everything that entered the folder up to the mark is known |
| The cursor of a folder | `folder_marks.behind` | Server | Host | What the folder holds before the mark that is still to bring. Nothing once all of it is brought |
| The last restart of a folder | `folder_marks.whole_at` | Server | none | When the folder was last read from its top. Nobody is told |
| Until when the host may be asked | `accounts.fetch_after` | Server | Host | Set when the host said stop, or a minute after a fetch that left emails to come |
| The last fetch and its error | `accounts.last_sync_at`, `last_error` | Server | Member | When the mailbox was last fetched, and the problem if one occurred |
| The emails kept | `emails` | Server | Member | Each email saras holds, in its thread. Only what is kept is shown |
| The credentials | `accounts.config_enc` | Member (connect, renew, change servers) | Server | Sealed with the server's secret. Nothing of a fetch changes them |

**The budget**, `SYNC_MAX_EMAILS` (50), is a constant of the server and not state: it is the most a fetch reads from its host, both folders together.

#### How a host counts

This is accidental state: it explains how the mark and the cursor are kept, not what they mean. It is the only place where the three hosts differ.

| Host | Mark (forward) | Cursor (backward) | Listing | Reading |
| --- | --- | --- | --- | --- |
| IMAP | the last UID known, with the folder's UID validity | a UID | one `SEARCH` by UID, five hundred at a time | one `FETCH` of the structure, then the messages whole or by their parts, in five commands at most |
| Gmail | a time; the next reading asks from four hours before it | the time of the oldest email brought | `messages.list`, identifiers only, five hundred a page | one batch of fifty |
| Microsoft Graph | a time, with the same four-hour margin | the time of the oldest email brought | one page of five hundred, identifiers only, and a second from the mark when the first lies wholly before it | batches of twenty |

### Requirements

The requirements are what the operations guarantee, split as KAOS splits them. **Maintain** requirements hold at every state; **Achieve** requirements are promises about later states. Each names the clause of the specification it comes from, where there is one.

**Maintain**

- **M1 Budget.** No more than fifty emails are read from a host in one fetch, both folders together. *(FetchMailbox: no more at a time than the server is set up for)*
- **M2 Window.** No email older than the days chosen is read, and none older than the retention. *(FetchMailbox)*
- **M3 The host's time.** A host is not asked before `fetch_after`, unless a member asks and the host did not say stop. *(FetchWhatIsLeft, FetchMailbox)*
- **M4 Stop obeyed.** A host that says stop is asked nothing more in that fetch, and is left alone until the time it said, an hour at most. *(FetchMailbox: a host that says stop is obeyed)*
- **M5 Kept stays.** An email kept is left as it is, and a fetch moves no thread. *(FetchMailbox)*
- **M6 Nothing else changes.** A fetch changes no other mailbox, and none of the credentials. *(FetchMailbox)*
- **M7 One at a time.** One fetch runs per mailbox, whichever server asks. Whoever asks meanwhile shares the one under way. *(FetchWhatIsLeft)*
- **M8 Honest marks.** The mark and the cursor move only as far as what was brought. What a host refuses in the middle loses nothing it gave. *(FetchMailbox)*
- **M9 Silence.** No log line holds an address, a folder, a body, or anything of a mail. *(decision 0012; not an operation's clause)*

**Achieve**

- **A1 Newest first.** Once a folder is chosen, its fifty most recent emails are kept at once, whatever the window. *(FetchMailbox: the first fetch of a mailbox)*
- **A2 Nothing lost.** An email that enters the watched folder within the window is kept by a later fetch, unless the host never hands it over or it is gone before a fetch sees it. *(FetchEveryMailbox, FetchMailbox: none is lost)*
- **A3 Left to come.** Emails left to come are fetched without a member, once the host may be asked. *(FetchWhatIsLeft)*
- **A4 Missed emails are found.** The folder is read from its top when it was not for a day, an hour while the host is not proven (Gaps, G4), and at every fetch of a mailbox that fetches only unread emails. *(FetchMailbox: the reading backward starts again)*
- **A5 Told.** What a fetch could not do is told as the mailbox's last error, by a code and a count. *(FetchMailbox: what went wrong is told and kept)*

### Operations

Each operation is one specification in [`tests/operations/specification/mailboxes/operations`](../tests/operations/specification/mailboxes/operations/). The main pre- and postcondition are given here; the specification has the rest.

| Operation | Agent | Entry | Triggered by | Main precondition | Main postcondition |
| --- | --- | --- | --- | --- | --- |
| **FetchMailbox** | Software | `POST /api/software/mailboxes/:id/fetch` | The software asks; a mailbox that watches a folder and has no last fetch | The mailbox is kept, and watches a folder | At most fifty emails read (M1); each kept once (M5); the mark and cursor move only as far as brought (M8); `fetch_after` is set exactly when emails are left to come |
| **FetchEveryMailbox** | Software | `POST /api/software/fetch-mailboxes` | The clock, every `SYNC_INTERVAL_MINUTES` (10); the software asks | A mailbox watches a folder | As FetchMailbox for each mailbox whose host may be asked (M3); no email kept is lost (A2) |
| **FetchWhatIsLeft** | Software | `POST /api/software/fetch-what-is-left` | The clock, every 15 seconds; the software asks | Emails are left to come, and the time kept has passed | As FetchMailbox for each such mailbox; a mailbox with nothing left is not fetched (M7) |
| **FetchMailboxNow** | Member | `POST /api/mailboxes/:id/fetch` | The fetch button of a board | The mailbox is kept, and the member may use it | As FetchMailbox: no folder is read from its top again because a member asked ([decision 0065](decisions/0065-a-member-who-asks-reads-no-more-than-the-clock.md)) |
| **FetchMailboxFromTheTop** | Member who manages the mailbox | `POST /api/mailboxes/:id/fetch-from-the-top` | "Fetch everything again", on the page of the mailbox | The mailbox is kept, and the member manages it | As FetchMailbox, and the reading backward of both folders starts again from the top |
| **ChooseWatchedFolder** | Member | `PUT /api/mailboxes/:id/folder` | The member chooses a folder, a window, or unread only | The mailbox watches another folder, or none | It watches this folder; no last fetch ([Gaps](#gaps), G1) |
| **RenewMailboxCredentials** | Member | `PUT /api/mailboxes/:id/password` | The member gives access again, after a password change | It has the credentials it had | Credentials replaced; no last fetch, last error cleared ([Gaps](#gaps), G1) |
| **ChangeMailboxServers** | Member | `PUT /api/mailboxes/:id/servers` | The member corrects the servers | It is reached as it was | Its configuration replaced; no last fetch ([Gaps](#gaps), G1) |
| **ConnectMailboxByServers** | Member | `POST /api/mailboxes/imap` | The member connects an address with its servers | The credentials work, and the address is not connected | The mailbox exists, watches no folder, and is not fetched |
| **ConnectMailboxByHostSignIn** | Member | `GET /api/oauth/:kind/callback` | The member comes back from the host's sign-in | The host's answer is valid | As ConnectMailboxByServers |
| **DisconnectMailbox** | Member | `DELETE /api/mailboxes/:id` | The member disconnects it | The organisation has it | It is gone, with its marks and its emails |

### Expectations of the mail host

Saras does not build the hosts, so it states what it expects of them, as KAOS states the expectations of an agent it does not build. Each is an assumption until the protocol in [`HACKING.md`](../HACKING.md#a-mail-host-held-to-what-a-fetch-assumes-of-it) has been run for the host with a real mailbox.

- **E1 Listing.** A host lists identifiers in the order and the filter asked, and says where a mark would stand. IMAP UIDs ascend, and are not given twice within a UID validity. Gmail lists the most recent first. A time filter is exact to the second at Gmail, to the millisecond at Graph.
- **E2 Reading.** A host hands over the messages asked for, whole or by their parts. In a batch, each call has an answer of its own.
- **E3 Stop.** A host that refuses for rate says so: a 429, or a 403 naming a quota or a rate, with `Retry-After` in seconds or as a date.
- **E4 Naming.** A host finds a message by its Message-ID (IMAP header search, Gmail `rfc822msgid:`) or by its conversation (Graph). When it refuses the question, the folder is read from its top instead. When it answers it wrongly, the restart finds the email.
- **E5 Counting.** Gmail counts a batch as its calls, in quota units. Graph takes twenty calls in one batch.
- **E6 Time.** A host's clock, and the time it shows a message, differ by less than the four-hour margin.

### Checks

Read once against the specification, on this branch:

- **Completeness.** M1 to M8 and A1 to A5 each appear in the clauses of FetchMailbox, FetchEveryMailbox or FetchWhatIsLeft. M9 is decision 0012's, and the hourly case of A4 is gap G4.
- **Consistency.** Three places where this document, the code and the specification differ: G1, G3 and G4 below.
- **Minimality.** The essential state is what the operations read and write. `folder_marks.whole_at` is kept for the daily restart only; nothing else of the state is read for it.

### Gaps

- **G1.** ChooseWatchedFolder, RenewMailboxCredentials and ChangeMailboxServers forget the folder marks, the code deletes `folder_marks`. Their specifications say "no last fetch" only.
- **G2.** Closed by [decision 0065](decisions/0065-a-member-who-asks-reads-no-more-than-the-clock.md): FetchMailboxNow restarts no folder, and FetchMailboxFromTheTop says that it restarts both.
- **G3.** A member's fetch is held by the host's stop, and not by the minute saras gives itself. FetchMailbox says a mailbox whose host may not be asked is not fetched, without the member's exception.
- **G4.** A folder of a host whose mark is not proven is restarted from the top every hour, not every day. FetchMailbox says "for a day". The hourly restart is a constant of the reader (`proven: false`, until E6 is checked).

## Part 1: the lifecycle of a mailbox

### 1.1 The states

A mailbox is connected once, and then passes between a few states. Connecting does not fetch anything; choosing a folder does. The states are derived from the essential state above, not stored: `Fresh` is no marks and no last fetch, `CatchingUp` is a cursor or a burst left to come, `Held` is a `fetch_after` still ahead.

```mermaid
stateDiagram-v2
    [*] --> Connected: connect, credentials seen to work
    Connected --> Fresh: ChooseWatchedFolder
    Fresh --> Following: first fetch brings the whole window
    Fresh --> CatchingUp: first fetch brings fifty, emails left to come
    CatchingUp --> Following: FetchWhatIsLeft brings the last of them
    Following --> CatchingUp: a fetch leaves emails to come
    Following --> Held: host says stop
    CatchingUp --> Held: host says stop
    Held --> Following: time passed, nothing left
    Held --> CatchingUp: time passed, emails left
    Following --> Fresh: ChooseWatchedFolder, RenewMailboxCredentials, ChangeMailboxServers
    CatchingUp --> Fresh: ChooseWatchedFolder, RenewMailboxCredentials, ChangeMailboxServers
    Held --> Fresh: ChooseWatchedFolder, RenewMailboxCredentials, ChangeMailboxServers
    Connected --> [*]: DisconnectMailbox
    Following --> [*]: DisconnectMailbox
    CatchingUp --> [*]: DisconnectMailbox
    Held --> [*]: DisconnectMailbox
    note right of Following
        Every SYNC_INTERVAL_MINUTES: forward from the mark.
        Backward from the cursor when a restart is due.
    end note
```

**Fresh** means the folder marks were forgotten and the last fetch cleared: the next fetch reads the folder as if connected anew (gap G1). Renewing credentials, changing servers and choosing a folder all leave a mailbox so, because what was known of the folder may no longer hold. Disconnecting removes the mailbox, and with it its marks.

### 1.2 Connecting a mailbox, and its first fetch

```mermaid
sequenceDiagram
    participant M as Member
    participant S as saras
    participant D as Database
    participant H as Mail host
    M->>S: ConnectMailbox, with credentials
    S->>H: log in, to be sure the credentials work
    S->>D: record the mailbox, no folder, no fetch
    Note over S: connecting does not fetch
    M->>S: ChooseWatchedFolder, folder and window
    S->>D: watch the folder, forget its marks, last fetch cleared
    S->>S: atOnce, a fetch of this mailbox now
    S->>H: one connection, for both folders
    S->>H: the top of the watched folder, as it is now
    S->>D: mark = top, cursor = top
    S->>H: list backward, up to four lists, and read the fifty most recent
    S->>D: keep those fifty, in their threads, and move the cursor past them
    S-->>M: the fifty most recent are shown at once, and how many are to come
    S->>D: fetch_after = one minute on, because emails are left to come
    loop Every 15 seconds, FetchWhatIsLeft, once fetch_after has passed
        S->>H: list backward from the cursor, read fifty more
        S->>D: keep them, move the cursor
        S->>D: fetch_after = one minute on while anything is left
    end
    Note over S: nothing left behind, fetch_after cleared, the mailbox is Following
```

Two things follow from this order. The member sees the newest emails within seconds, whatever the number of the window (A1). And the Sent folder waits: while the watched folder still has emails behind its cursor, the Sent folder is not read, and it is read once the watched folder is caught up.

### 1.3 Afterwards: what runs, and when

Once connected and caught up, a mailbox is fetched by the server's clock and by members. The table says what each trigger does, and what holds it back.

| Trigger | Operation | Frequency | What it reads | Held by |
| --- | --- | --- | --- | --- |
| Clock, `fetch-mailboxes` | FetchEveryMailbox | every `SYNC_INTERVAL_MINUTES` (10) | every mailbox with a watched folder whose host may be asked | `fetch_after` |
| Clock, `fetch-what-is-left` | FetchWhatIsLeft | every 15 seconds | mailboxes with emails left to come, once their `fetch_after` has passed | `fetch_after` |
| Member, the fetch button of a board | FetchMailboxNow | on demand, for each mailbox the member may use | as the clock ([decision 0065](decisions/0065-a-member-who-asks-reads-no-more-than-the-clock.md)) | only a host's stop; the minute saras gives itself does not hold a member (G3) |
| Who manages the mailbox, "Fetch everything again" on its page | FetchMailboxFromTheTop | on demand | as the clock, and both folders read from the top again | only a host's stop |
| Software, `POST /api/software/mailboxes/:id/fetch` | FetchMailbox | on demand, with the software's token | as the clock | as the clock |
| A member changes the folder, renews the credentials or the servers | FetchMailbox, once | once, at `atOnce` | a first fetch, as in 1.2 | none |

The clock takes its turn in the database, so one server of several runs each job. Each mailbox is held while it is fetched (`fetch-mailbox:<id>`); a second request meanwhile waits for the first, and then reads what it kept.

What a fetch reads of an already-caught-up mailbox is the **forward** part: what entered the watched folder since its mark, oldest first, fifty at most. The **backward** part runs only when a restart is due, which is decided per folder:

| Folder | Restart from the top when | Cadence |
| --- | --- | --- |
| Watched, IMAP | `whole_at` is older than a day, or who manages the mailbox asked from the top | daily |
| Watched, Gmail or Graph | the same, with an hour while the host is not proven (G4) | hourly |
| Watched, mailbox that fetches only unread emails | at every fetch: the host filters, and lists what is unread | every fetch |
| Sent | the watched folder's backlog finished in this fetch; more than twenty names asked in one fetch; or the same cadence as the watched folder | after connecting, then daily or hourly |

A restart is only a change of state: the cursor is set to the top, and the next fetch lists the window again. It costs one list and one database question when everything is already kept. Each restart logs, as a number and by kind of mailbox, how many emails the mark had not brought. Zero for weeks is how a time-based mark is shown to be sound.

### 1.4 Events that change what is known

| Member action | Marks | Last fetch | Effect |
| --- | --- | --- | --- |
| Choose the watched folder (or its window, or unread only) | forgotten | cleared | the next fetch is a first one, as in 1.2 |
| Renew the credentials (password, OAuth tokens) | forgotten | cleared, last error cleared | fetched anew at once |
| Change the servers | forgotten | cleared | fetched anew at once |
| Fetch | kept | set | one fetch, asked, which reads as the clock's |
| Fetch everything again | kept, but the folders are read from the top again | set | one fetch, from the top |
| Disconnect | deleted with the mailbox | gone | nothing is fetched again |

## Part 2: one fetch, happy and unhappy paths

### 2.1 The happy path

A fetch of a mailbox that works, with emails arriving, reads in this order: the watched folder forward, the watched folder backward if a restart is due or its backlog is unfinished, the Sent folder, then the proposals for what arrived.

```mermaid
flowchart TD
    T["Trigger: clock, member, or FetchWhatIsLeft"] --> F{"A watched folder chosen?"}
    F -- no --> F0["Told: the folder is required. Nothing read"]
    F -- yes --> H{"Held? fetch_after ahead, and not asked by a member, or the host said stop"}
    H -- yes --> H0["Told until when. Nothing read, nothing recorded"]
    H -- no --> L["Hold the mailbox in the database, and read it again as it is now"]
    L --> C["One connection to the host, for both folders"]
    C --> W["Watched folder: forward from the mark, then backward if due"]
    W --> S{"Watched folder has nothing left behind?"}
    S -- no --> SX["Sent folder not read this fetch"]
    S -- yes --> SE["Sent folder: forward, then backward if due, and what the emails that arrived answer"]
    SX --> P
    SE --> P["Proposals prepared for what arrived, where the organisation writes them at fetch"]
    P --> R["Record: last fetch, what went wrong, fetch_after, then release the hold"]
```

Inside each folder, the reading is the same two steps for every kind of mailbox: the host **lists** identifiers and says where its mark would stand; then saras asks its database **once** which of them it keeps; and the host **reads** the others in one go. Each batch is kept in four statements at most, whatever its size.

```mermaid
flowchart LR
    A["Forward: list the identifiers since the mark, less four hours for a time"] --> B["Database: which of them are kept, one question"]
    B --> C{"Unknown, within the budget?"}
    C -- "yes, all of them" --> D["Read them whole, in one go, and keep them in their threads"]
    C -- "some left" --> E["Read the first fifty; the mark stands; the rest comes at the next fetch, a minute on"]
    D --> F["Mark moves to the last identifier listed, once all are known"]
    E --> F
```

With nothing arrived, a fetch is cheap: over IMAP one connection and two searches answered with nothing; at Gmail two lists; at Microsoft two pages of nothing.

### 2.2 The unhappy paths, and what recovers them

The table lists what goes wrong, what saras does with it at once, and whether it comes right again without anyone acting, with a member's action, or not at all.

```mermaid
flowchart TD
    E["Something goes wrong in a fetch"] --> K{"What kind?"}
    K -- "host says stop: 429, quota, Retry-After" --> A1["Recovered by saras: progress kept, host left alone until its time, then resumed"]
    K -- "host hands over some messages in error" --> A2["Recovered by saras: passed and counted, brought at the next restart"]
    K -- "connection, timeout or login fails" --> A3["Recovered by saras: what was kept stays, retried at the next clock tick"]
    K -- "mailbox changed meanwhile: folder, credentials" --> A4["Recovered by saras: the reading is not kept, the next fetch reads again"]
    K -- "folder too large, credentials refused, folder gone" --> B1["Needs a member: told in the mailbox's error, and acted on in the interface"]
    K -- "emails older than the window, or deleted on the host before any fetch" --> C1["Not recoverable by saras: never seen"]
```

| # | Situation | What saras does | How it comes right | Member acts? |
| --- | --- | --- | --- | --- |
| 1 | **Host says stop**: 429, a 403 that names a quota or a rate, or a batch refused with `Retry-After` | Keeps what it read and counts it. Sets `fetch_after` to the host's time: five minutes where it names none, an hour at most. Tells the member `sync.hostAsksToWait` with that time | The clock resumes after the time. A member asking is held only by the host's own stop (G3) | No |
| 2 | **Host hands over some messages in error** (an answer in a batch that is neither a success nor a not found, without a stop) | Passes them: the mark moves on. Counts them, and logs the number (`sync.someNotRead`) | Brought at the next restart of the watched folder, which lists the window again | No |
| 3 | **Connection, timeout, or login fails** part way | Each step is kept as it is read, so what came before the failure stays. Records `sync.fetchFailed`, which names no host's words: the member is told what to check. Logs the kind only | The next clock tick (every 10 minutes), which finds the mark where it stood | Only if the credentials are wrong |
| 4 | **Mailbox changed while it was read**: its folder, its credentials, or its last fetch | The marks of that reading are not kept; logged as a count | The next fetch reads again from the marks as they are | No |
| 5 | **Two servers, or a member and the clock, ask at once** | A database hold per mailbox: the second waits, then reads what the first kept. A member shares a fetch already running | Automatic | No |
| 6 | **Process stops mid-fetch** | Every write is idempotent (keyed by the host's identifier), and a mark moves only once everything up to it is known | The next fetch lists again, finds what is kept, and reads the rest | No |
| 7 | **IMAP folder recreated**: its UID validity changed | The mark is void: the folder is read from its top | That fetch | No |
| 8 | **A mark misses an email**: a message moved in late, marked unread again, or arrived late with an old date | Nothing at fetch. The restart of the watched folder lists the window again and finds it; logged as `found` | Within an hour (Gmail, Graph) or a day (IMAP); at every fetch for a mailbox that fetches only unread emails | No |
| 9 | **A reply is sent before the email it answers is brought** | The emails that arrive name what they answer; the Sent folder is asked for those by name, in one question. Above twenty names, Sent is read from its top | That fetch, or the next restart | No |
| 10 | **More than fifty emails at once** | Fetched in turns, oldest first, a minute apart. The member is told how many are to come | FetchWhatIsLeft, until the window is done | No |
| 11 | **The Sent folder cannot be found or read** | What arrived is kept and counted. The Sent failure is the mailbox's error; the watched folder is not held up | The next fetch | Possibly, if the host's folder is missing |
| 12 | **A burst of more than five hundred emails in the four hours before the mark, on Microsoft** | The first page lies wholly before the mark, so a second is asked from the mark on, and what came after it is read | That fetch; the burst itself comes fifty a fetch, oldest first | No |
| 13 | **Folder too large**: more than 2,000 unread emails in the watched folder of a mailbox that fetches only unread emails | The most recent are brought, read from the top at every fetch. The mailbox's error is `sync.folderTooLarge` | Not by itself | **Yes**: fetch fewer days, or watch a smaller folder |
| 14 | **Credentials refused**: wrong or revoked password, or consent withdrawn | Nothing read. The mailbox's error is `sync.fetchFailed` | Not by itself | **Yes**: renew the credentials, which forgets the marks and fetches anew |
| 15 | **Watched folder deleted or renamed on the host** | The listing fails: `sync.fetchFailed` | Not by itself | **Yes**: choose another folder |
| 16 | **Emails older than the window** | Never fetched, by design: the window is the days chosen, never past retention | None | Only by widening the window, within retention |
| 17 | **An email deleted or moved out of the watched folder on the host before any fetch saw it** | It is not listed, so it is never kept | None: saras never held it | No |
| 18 | **A message the host never hands over, however often asked** | Counted as not handed over at each restart | Only if the host recovers | No |
| 19 | **More than 2,000 emails enter a Gmail label within four hours** | The most recent are brought at once. The mark moves to the top, and what is behind it is read backward as any folder's, fifty a fetch. The mailbox's error is `sync.folderTooLarge` at that fetch | Automatic: the backward reading goes on | No |
| 20 | **A reply to an email saras does not hold, or a sent message that joins no thread it holds** | Not kept, by design ([decision 0042](decisions/0042-a-sent-reply-is-an-email-of-its-thread.md)) | None | No |

Rows 1 to 12 and 19 are the failures a fetch is built for: saras keeps what it can, says what happened, and comes back without anyone acting. Rows 13 to 15 need a member, and row 13 is only partly recoverable: its older unread emails are not brought while the folder is that large. Rows 16 to 18 and 20 are not recoverable by saras; rows 16 and 20 are the window and the design working as chosen, not failures.

### 2.3 What a member and an operator see

A member sees, on the mailbox: when it was last fetched; what went wrong, as a problem code (`sync.*`, worded by the interface in every language, from `src/tooling/messages.ts`); and how many emails are to come (`toCome`). Nothing else of a fetch is shown, and the marks are not shown at all.

The logs say what happened by kind of mailbox, and never a folder, an address, a body or anything of a mail (M9, decision 0012):

| Line | When |
| --- | --- |
| `mailbox fetched` | every fetch: how many brought, how many to come, the problem if any, how long it took |
| `mailbox not fetched` | the fetch failed; the kind of the failure |
| `folder read again from its top` | a restart found emails the mark had not brought, with how many (`found`) |
| `messages not handed over by the host` | row 2, with how many |
| `a folder holds more than is listed of it` | row 13 and row 19 |
| `what was sent could not be asked for by what it answers` | row 9: the host did not answer the question by name |
| `what was read of a folder is not kept, its mailbox having changed meanwhile` | row 4 |

## Where the code is

| Concern | File |
| --- | --- |
| Which mailboxes to fetch, and when: the clock's jobs | `software/saras/src/tooling/tasks.ts`, `src/domain/mailboxes/fetch-every-mailbox.ts`, `fetch-what-is-left.ts`, `fetch-mailbox-now.ts`, `fetch-mailbox.ts` |
| One fetch: hold, connection, both folders, proposals, record | `software/saras/src/domain/mailboxes/fetch-mailbox.ts` |
| Reading one folder, forward and backward, and its restarts | `software/saras/src/domain/mailboxes/read-folder.ts`, `computations/reading.ts` (pure) |
| The marks, in the database | `software/saras/src/domain/mailboxes/state/marks.ts`, `software/saras/src/tooling/db/migrations/0026-a-folder-has-a-mark.ts` |
| What is kept of a batch, in one statement each | `software/saras/src/domain/emails/state/fetched.ts`, `computations/threads.ts` (pure) |
| IMAP: one connection, lists by UID, reads by structure | `software/saras/src/tooling/mail/imap/reader.ts`, `imap/structure.ts` |
| Gmail: lists by label and time, batches of fifty | `software/saras/src/tooling/mail/gmail/reader.ts`, `gmail/batch.ts` |
| Microsoft Graph: lists by folder and time, batches of twenty | `software/saras/src/tooling/mail/graph/reader.ts` |
| What a host says to wait | `software/saras/src/tooling/mail/wait.ts` |

The tests that hold this behaviour are `software/saras/test/integration/a-mailbox-is-fetched-in-turns.test.ts` (each kind of mailbox, turn after turn, with counted calls), `a-host-refuses-in-the-middle.test.ts`, `a-file-is-not-read-at-fetch.test.ts`, `what-was-sent-is-asked-for-by-name.test.ts`, and the readers' unit tests in `software/saras/test/unit/` (`graph-reader.test.ts` holds the burst of row 12). The operations are specified in [`tests/operations/specification/mailboxes/operations`](../tests/operations/specification/mailboxes/operations/).

## What is not yet known

The expectations of the mail hosts, E1 to E6, are assumptions until they have been checked. No stack talks to Google or Microsoft. The protocol in [`HACKING.md`](../HACKING.md#a-mail-host-held-to-what-a-fetch-assumes-of-it) checks them, once for each host with a real mailbox. Until then, the folders of those hosts are restarted from the top every hour, not every day (G4). Once the protocol has run, the reader's `proven` flag changes for that host.
