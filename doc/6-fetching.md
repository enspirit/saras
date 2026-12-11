# Fetching a mailbox

How saras brings the emails of a connected mailbox in: when it does, what it asks the mailbox, what it keeps, and what happens when a host refuses or fails. The why of the design is in [decision 0061](decisions/0061-a-folder-is-read-two-ways.md) (a folder is read two ways, forward from a mark and backward behind a cursor); the operations are specified in [`tests/operations/specification/mailboxes`](../tests/operations/specification/mailboxes/); the code is in [`software/saras/src/domain/mailboxes/`](../software/saras/src/domain/mailboxes/) and [`software/saras/src/tooling/mail/`](../software/saras/src/tooling/mail/).

The document has two parts. **Part 1** is the lifecycle of a mailbox: what happens when one is connected, and what happens every few minutes afterwards. **Part 2** is one fetch: its happy path, and its unhappy paths, with what saras recovers from on its own, what a member must do, and what cannot be recovered.

## Vocabulary

| Term | Meaning |
| --- | --- |
| **Mailbox** | A connected address, reached by its servers (IMAP, with SMTP to send) or by a host it signs in with (Gmail, Microsoft Graph). One row of `accounts`. |
| **Watched folder** | The one folder a fetch reads, chosen by a member. Nothing is fetched before it is chosen. |
| **Sent folder** | The folder of what the mailbox sent: IMAP `\Sent`, the Gmail label `SENT`, the Graph well-known `sentitems`. Read only for the replies that join a thread saras holds ([decision 0042](decisions/0042-a-sent-reply-is-an-email-of-its-thread.md)). |
| **Window** | How far back a fetch reads: the days a member chose (`fetch_days`), never further back than `RETENTION_DAYS` (30). `SYNC_DAYS` (7) until a member chooses. |
| **Budget** | How many emails a fetch reads from its host: `SYNC_MAX_EMAILS` (50), both folders together. |
| **Mark** | Forward position of a folder: everything that entered it up to the mark is known. |
| **Cursor** (`behind`) | Backward position: what the folder holds before it is still to bring. `null` once nothing is left. |
| **`whole_at`** | When the backward reading last started from the top of the folder. |
| **`fetch_after`** | Until when the host may not be asked. Set when the host said stop, or a minute after a fetch that left emails to come. |
| **Kept** | An email saras holds, in a thread. Only kept emails are shown. |

What a mark and a cursor are depends on what the host counts by:

| Kind | Mark (forward) | Cursor (backward) | Listing | Reading |
| --- | --- | --- | --- | --- |
| IMAP | the last UID known, with the folder's UID validity | a UID | one `SEARCH` by UID, five hundred at a time | one `FETCH` of the structure, then the messages whole or by their parts, in five commands at most |
| Gmail | a time; the next reading asks from four hours before it | the time of the oldest email brought | `messages.list`, identifiers only, five hundred a page | one batch of fifty |
| Microsoft Graph | a time, with the same four-hour margin | the time of the oldest email brought | one page of five hundred, identifiers only, and a second from the mark when the first lies wholly before it | batches of twenty |

## Part 1: the lifecycle of a mailbox

### 1.1 The states

A mailbox is connected once, and then passes between a few states. Connecting does not fetch anything; choosing a folder does.

```mermaid
stateDiagram-v2
    [*] --> Connected: ConnectMailbox, credentials seen to work
    Connected --> Fresh: ChooseWatchedFolder
    Fresh --> CatchingUp: first fetch brings fifty, emails left to come
    CatchingUp --> CatchingUp: FetchWhatIsLeft, fifty a minute
    CatchingUp --> Following: nothing left behind
    Fresh --> Following: first fetch brings everything in the window
    Following --> Following: every SYNC_INTERVAL_MINUTES, forward; backward when a restart is due
    Following --> Held: host said stop, until its Retry-After
    CatchingUp --> Held: host said stop
    Held --> Following: the time has passed
    Following --> Fresh: RenewMailboxCredentials, ChangeMailboxServers, or ChooseWatchedFolder again
    CatchingUp --> Fresh: RenewMailboxCredentials, ChangeMailboxServers, or ChooseWatchedFolder again
    Connected --> [*]: DisconnectMailbox
    Following --> [*]: DisconnectMailbox
    CatchingUp --> [*]: DisconnectMailbox
```

**Fresh** means the folder marks were forgotten (`folder_marks` rows deleted, `last_sync_at` and `fetch_after` cleared): the next fetch reads the folder as if connected anew. Renewing credentials, changing servers and choosing a folder all do this, because what was known of the folder may no longer hold. Disconnecting removes the mailbox and, with it, its marks.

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
    S->>S: atOnce: a fetch of this mailbox, now
    S->>H: one connection, for both folders
    S->>H: the top of the watched folder, as it is now
    S->>D: mark = top, cursor = top
    S->>H: list backward, up to four lists, and read the fifty most recent
    S->>D: keep those fifty, in their threads; cursor moves past them
    S-->>M: the fifty most recent are shown at once; fetch says how many are to come
    S->>D: fetch_after = one minute on, because emails are left to come
    loop Every 15 seconds, FetchWhatIsLeft, once fetch_after has passed
        S->>H: list backward from the cursor, read fifty more
        S->>D: keep them, move the cursor
        S->>D: fetch_after = one minute on while anything is left
    end
    Note over S: nothing left behind: fetch_after cleared, the mailbox is Following
```

Two things follow from this order. The member sees the newest emails within seconds, whatever the number of the window. And the Sent folder waits: while the watched folder still has emails behind its cursor, the Sent folder is not read at all, and it is read once the watched folder is caught up.

### 1.3 Afterwards: what runs, and when

Once connected and caught up, a mailbox is fetched by the server's clock and by members. The table says what each trigger does, and which host calls it makes.

| Trigger | Which operation | Frequency | What it reads | Held by |
| --- | --- | --- | --- | --- |
| Clock, `fetch-mailboxes` | FetchEveryMailbox | every `SYNC_INTERVAL_MINUTES` (10) | every mailbox with a watched folder whose host may be asked | `fetch_after` |
| Clock, `fetch-what-is-left` | FetchWhatIsLeft | every 15 seconds | mailboxes with emails left to come, once their `fetch_after` has passed | `fetch_after` |
| Member, "Fetch now" | FetchMailboxNow | on demand | as the clock, and it **restarts both folders from the top** | only by a host's stop; the minute saras gives itself does not hold a member |
| Software, `POST /api/software/mailboxes/:id/fetch` | FetchMailbox | on demand, by the software's token | as the clock | as the clock |
| A member changes the folder, renews credentials or servers | `atOnce` | once | a first fetch, as in 1.2 | none |

The clock takes its turn in the database, so one server of several runs each job. Each mailbox is held while it is fetched (`fetch-mailbox:<id>`); a second request meanwhile waits for the first and then reads what it kept.

What a fetch reads of an already-caught-up mailbox is the **forward** part: what entered the watched folder since its mark, oldest first, fifty at most. The **backward** part runs only when a restart is due, which is decided per folder:

| Folder | Restart from the top when | Cadence |
| --- | --- | --- |
| Watched, IMAP | `whole_at` is older than a day, or the mailbox was asked for | daily |
| Watched, Gmail or Graph | the same, but with an hour: the mark is not yet proven for those hosts | hourly |
| Watched, mailbox that fetches only unread emails | at every fetch: the host filters, and lists what is unread | every fetch |
| Sent | the watched folder's backlog finished in this fetch; more than twenty names were asked for in one fetch; or as the watched folder, on the same cadence | after connecting, then daily or hourly |

A restart is only a change of state: the cursor is set to the top and the next fetch lists the window again. It costs one list and one database question when everything is already kept. Each restart logs, as a number and by kind of mailbox, how many emails the mark had not brought. Zero for weeks is how a time-based mark is shown to be sound.

### 1.4 Events that change what is known

| Member action | Marks | Last fetch | Effect |
| --- | --- | --- | --- |
| Choose the watched folder (or its window, or unread only) | forgotten | cleared | the next fetch is a first one, as in 1.2 |
| Renew credentials (password, OAuth tokens) | forgotten | cleared, host stop cleared | fetched anew at once |
| Change servers | forgotten | cleared | fetched anew at once |
| Fetch now | kept, but both folders restart from the top | set | one fetch, asked |
| Disconnect | deleted with the mailbox | gone | nothing is fetched again |

## Part 2: one fetch, happy and unhappy paths

### 2.1 The happy path

A fetch of a mailbox that works, with emails arriving, reads in this order: the watched folder forward, the watched folder backward if a restart is due or its backlog is unfinished, the Sent folder, then the proposals for what arrived.

```mermaid
flowchart TD
    T["Trigger: clock, member, or FetchWhatIsLeft"] --> F{"A watched folder chosen?"}
    F -- no --> F0["Told: the folder is required. Nothing read"]
    F -- yes --> H{"Held? fetch_after is ahead and not asked by a member, or the host said stop"}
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

Inside each folder, the reading is the same two steps for every kind of mailbox: the host **lists** identifiers and says where its mark would stand, then saras asks its database **once** which of them it keeps, and the host **reads** the others in one go. Each batch of emails is kept in four statements at most, whatever its size.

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
    K -- "connection, timeout or login fails" --> A3["Recovered by saras: nothing lost that was kept, retried at the next clock tick"]
    K -- "mailbox changed meanwhile: folder, credentials" --> A4["Recovered by saras: the reading is not kept, the next fetch reads again"]
    K -- "folder too large, or credentials refused, or folder gone" --> B1["Needs a member: told in the mailbox's error, and acted on in the interface"]
    K -- "emails older than the window, or deleted on the host before any fetch" --> C1["Not recoverable by saras: never seen"]
```

| # | Situation | What saras does | How it comes right | Member acts? |
| --- | --- | --- | --- | --- |
| 1 | **Host says stop**: 429, a 403 that names a quota or a rate, or a batch refused with `Retry-After` | Keeps what it read and counts it. Sets `fetch_after` to the host's time: five minutes where it names none, an hour at most. Tells the member `sync.hostAsksToWait` with that time | The clock resumes after the time. A member asking is held only by the host's own stop | No |
| 2 | **Host hands over some messages in error** (an answer in a batch that is neither a success nor a not found, without a stop) | Passes them: the mark moves on. Counts them, and logs the number (`sync.someNotRead`) | Brought at the next restart of the watched folder, which lists the window again | No |
| 3 | **Connection, timeout, or login fails** part way | Each batch is kept as it is read, so what came before the failure stays. Records `sync.fetchFailed`, which names no host's words: the member is told what to check. Logs the kind only | The next clock tick (every 10 minutes), which finds the mark where it stood | Only if the credentials are wrong |
| 4 | **Mailbox changed while it was read**: its folder, its credentials, or its last fetch | The marks of that reading are not kept; logged as a count | The next fetch reads again from the marks as they are | No |
| 5 | **Two servers, or a member and the clock, ask at once** | A database hold per mailbox: the second waits, then reads what the first kept. A member shares a fetch already running | Automatic | No |
| 6 | **Process stops mid-fetch** | Every write is idempotent (keyed by the host's identifier), and a mark moves only once everything up to it is known | The next fetch lists again, finds what is kept, and reads the rest | No |
| 7 | **IMAP folder recreated**: its UID validity changed | The mark is void: the folder is read from its top | That fetch | No |
| 8 | **A mark misses an email**: a message moved in late, marked unread again, or arrived late with an old date | Nothing at fetch. The restart of the watched folder lists the window again and finds it; logged as `found` | Within an hour (Gmail, Graph) or a day (IMAP); at every fetch for a mailbox that fetches only unread emails | No |
| 9 | **A reply is sent before the email it answers is brought** | The emails that arrive name what they answer; the Sent folder is asked for those by name, in one question. Above twenty names, Sent is read from its top | That fetch, or the next restart | No |
| 10 | **More than fifty emails at once** | Fetched in turns, oldest first, a minute apart. The member is told how many are to come | `FetchWhatIsLeft`, until the window is done | No |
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

The logs say what happened by kind of mailbox, and never a folder, an address, a body or anything of a mail (decision 0012):

| Line | When |
| --- | --- |
| `mailbox fetched` | every fetch: how many brought, how many to come, the problem if any, how long it took |
| `mailbox not fetched` | the fetch failed; the kind of the failure |
| `folder read again from its top` | a restart found emails the mark had not brought, with how many (`found`) |
| `messages not handed over by the host` | row 2, with how many |
| `a folder holds more than is listed of it` | row 13 |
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

The tests that hold this behaviour are `software/saras/test/integration/a-mailbox-is-fetched-in-turns.test.ts` (each kind of mailbox, turn after turn, with counted calls), `a-host-refuses-in-the-middle.test.ts`, `a-file-is-not-read-at-fetch.test.ts`, `what-was-sent-is-asked-for-by-name.test.ts`, and the readers' unit tests in `software/saras/test/unit/`. The operations are specified in `tests/operations/specification/mailboxes/operations/FetchMailbox.yml`, `FetchMailboxNow.yml` and `FetchWhatIsLeft.yml`.

## What is not yet known

No stack talks to Google or Microsoft. Their lists are assumed to filter and order as documented, a batch to count as its calls, and a four-hour margin to be enough, until the protocol in [`HACKING.md`](../HACKING.md#a-mail-host-held-to-what-a-fetch-assumes-of-it) has been run for each host with a real mailbox. Until then, their folders are restarted from the top every hour, not every day. Once run, the reader's `proven` flag changes for that host.
