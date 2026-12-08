# Brief — a person in several organisations, and boards across them

A plan, of which the prerequisite is built: a mailbox is connected once ([2b](#2b-a-mailbox-connected-once--no-for-one-case), [decision 0030](decisions/0030-a-mailbox-is-connected-once-on-the-installation.md)), and a person has a membership, with a session that says which organisation it acts in ([2a](#2a-person-membership-session--yes-entirely), [decision 0031](decisions/0031-a-session-says-which-organisation-it-acts-in.md)). Of what follows, the contest for a mailbox is built ([3a](#3a-the-contest-for-a-mailbox), [decision 0032](decisions/0032-a-contested-mailbox-passes-to-who-proves-it.md)), and a person may be a member of several organisations ([3c](#3c-several-memberships), [decision 0035](decisions/0035-a-browser-acts-in-one-organisation-at-a-time.md)). It says where the model must go, what can be done first without a member seeing any difference, and how the feature is built afterwards. Its purpose today is to tell which parts of the API are worth specifying now, and which will move.

Vocabulary and the present state are in [the specification of the operations](../tests/operations/), its [state](../tests/operations/specification/) and its [agents](../tests/operations/specification/agents.yml); the layout of the code in the [architecture](3-architecture.md).

## Where it stands

Written on 2026-12-04, for whoever takes this up without having followed it. Bring it up to date with each step.

| Step | State | Its record |
| --- | --- | --- |
| A start state for the black-box suite, and its coverage | Done | [`tests/operations`](../tests/operations/README.md) |
| 2b. A mailbox connected once | Built | [Decision 0030](decisions/0030-a-mailbox-is-connected-once-on-the-installation.md), migration `0008` |
| 2a. Person, membership, session | Built: no specification was touched, and all pass | [Decision 0031](decisions/0031-a-session-says-which-organisation-it-acts-in.md), migration `0009` |
| 3a. The contest for a mailbox | Built, with one condition the plan did not have | [Decision 0032](decisions/0032-a-contested-mailbox-passes-to-who-proves-it.md) |
| 3b. The two gates | Built: no specification was touched, and all pass | [Decision 0033](decisions/0033-an-administrator-acts-on-a-membership.md), migration `0010` |
| The old columns, `users.org_id` and `users.role` | Gone, with their trigger, at the product owner's word: a release sooner than planned | [Decision 0034](decisions/0034-a-person-says-no-organisation.md), migration `0011` |
| 3c. Several memberships | Built, server and interface: four operations more, on a Background where people are of both organisations | [Decision 0035](decisions/0035-a-browser-acts-in-one-organisation-at-a-time.md), migration `0012` |
| 3d. Looking across organisations | Open: a product question. A board of no organisation was built, and withdrawn before it was released | [3d](#3d-looking-across-organisations--open) |
| 3e. Attributes across organisations | Open: a product question | |

**How each step was built**, at the product owner's request: one commit for what changes in the specification of [`tests/operations`](../tests/operations/), which may leave cases red, then one for the implementation that turns them green, with its decision and the documents. A step that changes nothing for a member has no first commit, and that is its test.

### To check before this reaches a database that holds something

- **An address held twice.** Migration `0008` fails whole on one, and the server does not start. The QA database was not looked at. What counts them and names none: `SELECT count(*) FROM (SELECT email FROM accounts GROUP BY email HAVING count(*) > 1) twice;`
- **A server of 2.x, on the new schema.** It cannot make a person there: it names the two columns that are gone, and CreateOrganization and AcceptInvitation answer `500` for as long as it runs beside the new one ([decision 0034](decisions/0034-a-person-says-no-organisation.md)). None was run beside a new one.

### Open, for the product's owner

1. **Connecting by servers tells whether an address is connected anywhere on the installation**, to a member of any organisation: the address is what they typed, and nothing ties it to the servers given. The refusal was left as it is: B7 of [the deviation candidates](deviation-candidates.md).
2. **An address is claimed by typing it.** Whoever connects it by servers of their own holds it, and its true owner is refused, unless they sign in at its host and the holder's credentials are refused or their organisation the younger. Only the operator settles it ([decision 0032](decisions/0032-a-contested-mailbox-passes-to-who-proves-it.md), its consequences).
3. **Three choices of decision 0032 were made in building it**, and not asked: a mailbox the member may already use is never contested, it is renewed; the credentials held are tried at both servers, so that a holder whose outgoing server refuses them loses the mailbox; organisations of the same age keep things as they are, which is also what holds of a colleague's own mailbox.
4. **The demo and the Background of the suite want the same mailbox.** After the operations suite, `emb run demo` is refused it until the development database is emptied ([`software/storage`](../software/storage/README.md), its status). The other way is a Background whose mailbox has another address.
5. **An invitation link tells whether its address has an account on the installation**, to whoever holds it: an administrator who invites, to begin with. InviteMember told it before, by refusing; B8 of [the deviation candidates](deviation-candidates.md).
6. **Five choices of decision 0035 were made in building it**, and not asked: starting another organisation is allowed where sign-up is open, and nowhere else; leaving an organisation asks for the password, as deleting one's account does; who leaves or is removed is signed out on the browsers that acted there, and not moved to another of their organisations, but for the browser they leave from; a person signs in where they last chose to act; a tab that comes back to the front starts over in the organisation its browser acts in.
7. **What a person of several organisations sees of them at once**: [3d](#3d-looking-across-organisations--open), below. The interface offers one thing today, in the settings: choosing the organisation worked in.
8. What 3e asks, below.

### Held by no test

- A mailbox contested by a sign-in at Google or Microsoft, from end to end: what a host's refusal is taken for is tested by its kind, on answers stood in for. Nor is the refusal of an address already connected, when it comes back from such a sign-in: both go through the `connectMailbox` the cases by servers go through.
- Two members contesting one mailbox at the same moment: that a mailbox is forgotten only while it holds the credentials that were tried is tested alone.
- Two members connecting an address nobody holds at the same moment, which the index settles: what the second is answered was not looked at.
- The interface of 3c, but by hand in a browser: joining with an account, choosing and starting an organisation, on the Background `test/in-several`; a tab following its browser, on a stack of the integration tests, the tab told it came back by the script that looked. Leaving an organisation was not clicked through.

### What the next step starts from

- `memberships` alone says who is a member of what, and a session always names the organisation it acts in. A person is made with their membership, in one transaction; when an organisation goes, the server takes those of its members who are members of nothing else.
- The seeds hold `memberships`: the demo and `test/base` were rebuilt ([`software/storage`](../software/storage/README.md)).
- A person becomes a member of a second organisation through the front door, and the suite has a Background where two people are members of both: `test/in-several`, a hook over `test/base` ([`tests/operations`](../tests/operations/README.md)).
- `mayUse` still means "in the organisation acted in, mine or shared": nothing reads a mailbox of another organisation the person is a member of. That is for 3d, if its answer wants it.

## The aim

- A person belongs to several organisations, with a role in each.
- They work in one organisation at a time, as today, or look across: boards that show emails from mailboxes of different organisations.
- A mailbox is connected once on the installation.

## What was settled

| Question | Answer |
| --- | --- |
| What identifies a mailbox | Its address alone, across the installation, whatever its kind (IMAP, Google, Microsoft). |
| Where a mailbox lives | In exactly one organisation: its emails take their attributes, rules, prompts, key and writing setting from it. |
| May a refusal reveal that an address is connected elsewhere | Yes: it is only given once the credentials were seen to work. Which proves less than was thought when the mailbox is connected by its servers: see [where it stands](#open-for-the-products-owner). |
| Who gets a contested mailbox | Working credentials win over refused ones. When both work, the older organisation (`organizations.created_at`) wins. When the credentials held cannot be tried (timeout, provider down), nothing changes hands. Built with one condition more: only who was let in to the very mailbox held contests it, since an address typed beside servers proves nothing ([decision 0032](decisions/0032-a-contested-mailbox-passes-to-who-proves-it.md)). |
| What happens to what the loser kept | Erased, not moved. The loser sees a mailbox disconnected, and is not told by whom. |
| Existing duplicates | There are none. The migration assumes it and fails whole if it is wrong. Not verified on the QA database: see [where it stands](#to-check-before-this-reaches-a-database-that-holds-something). |
| The isolation guarantee | Restated, not dropped: a person sees what each of their memberships allows; a board across organisations is personal, never shared; an organisation's key never writes for another's mail. |

Each of these becomes a record in [`decisions/`](decisions/) when its part is built.

## 1. How the model must evolve

### Before the prerequisite

| Fact | Where |
| --- | --- |
| A person and their membership are one row: address, password and second factor, with `org_id` and `role`. | `users` |
| An address is a member of one organisation at most. | `users.email` is unique; InviteMember refuses a taken address |
| A session names a person; the organisation follows from the person. | `sessions.user_id`; `membersOnly` in `src/tooling/http/session.ts` |
| An operation acts on behalf of `Actor { member, organization }`. | `src/domain/world.ts`, received by about 70 files |
| A mailbox is unique per organisation and kind. | index `accounts_identity (org_id, kind, email)` |
| "May use a mailbox": in my organisation, and mine or shared. | `mayUse` in `src/domain/mailboxes/state/mailboxes.ts` |
| A board belongs to one organisation and one member; its filter names mailboxes and attributes by their numbers, which are unique across the installation. | `boards`, `shared/board.ts` |

### The target

| Object | Holds | Change |
| --- | --- | --- |
| Person | Address, password, second factor, language | `users`, without `org_id` and `role` |
| Membership | Person, organisation, role | New: `memberships (user_id, org_id, role)`, unique on the pair |
| Session | Person, and the organisation acted in | `sessions.org_id` added |
| Mailbox | Address unique on the installation, one organisation, owner, shared or not | Index on `accounts (email)` replaces `accounts_identity` |
| Board | As now; later, its organisation may be absent for a personal board across organisations | `boards.org_id` nullable, with the feature only |
| Email, attribute, prompt, invitation, proposal, reply | As now | None |

Signature and the order of boards stay with the person for now. Either may later belong to the membership; moving a column is cheap and blocks nothing.

### Derived notions, restated

| Notion | Today | Target |
| --- | --- | --- |
| Actor | Member and organisation | Person, membership (the role), organisation |
| May use a mailbox | In my organisation, mine or shared | In the organisation acted in, mine or shared. Across organisations: in an organisation I am a member of, mine or shared. |
| Administrator | `users.role = 'admin'` | The role of the membership in the organisation concerned |
| The organisation of an action on an email or a mailbox | The actor's | The mailbox's. The same today; the only right one across organisations. |

### Two rules that follow

- **A role is read from the membership, an organisation from the thing acted on.** Nothing reads `member.org_id` or `member.role` directly once the prerequisite is done.
- **Filters keep naming things by numbers unique on the installation.** An attribute or a mailbox is never named in a filter by a key that only means something inside one organisation.

## 2. Can the prerequisite be done with nothing changing for a member?

Almost. The prerequisite is two pieces of work, and they do not answer alike.

### 2a. Person, membership, session — yes, entirely

| Step | What |
| --- | --- |
| Migration | `memberships`, filled from `users (id, org_id, role)`; `sessions.org_id`, nullable, filled from the person. |
| State | A session is opened with the organisation of the person's membership. `membersOnly` builds the actor from the session's organisation and the membership. |
| Domain | `Actor` gains the membership; every reading of `member.role` (about 20) and of `member.org_id` goes through it. |
| Guards | Unchanged in effect: everyone still has exactly one membership, because InviteMember and CreateOrganization still refuse a taken address. |

No route is added, removed or renamed. No answer changes shape or status:

- `/members/:id` keeps naming a person, who is one member of the organisation acted in.
- `GET /me` keeps one `organization` and one `role`: those of the organisation acted in.
- Every route that says nothing of an organisation keeps meaning "in mine", which becomes "in the one my session is in".

So the integration suite and every specification of [`tests/operations`](../tests/operations/) written before this work must pass unchanged after it. That is the test of the work.

One cost is hidden from the API: while an upgrade is under way, a server of the previous version still writes `users.org_id` and `users.role` and opens sessions without an organisation. The new version must tolerate both until a later migration removes the old columns: a session without an organisation falls back to the person's only membership, and a trigger on `users` keeps `memberships` in step. This is covered by a migration test, not by the API.

### 2b. A mailbox connected once — no, for one case

| | Before | After |
| --- | --- | --- |
| Connecting an address already connected in another organisation | 201 | 409, `mailboxes.alreadyConnected` |
| Connecting an address already connected in the same organisation by another kind | 201 | 409, `mailboxes.alreadyConnected` |
| Everything else | | Unchanged |

It cannot be iso-functional because the rule itself is a new refusal. What stays put:

- No route changes, and no answer changes shape: the status and the code are the ones the same organisation already gets today.
- On the data as it is, no member sees a difference: the case does not occur.
- One existing test says the opposite and is turned around: `test/integration/separate-organisations.test.ts`, "The same mailbox may be connected by another organisation" (a file that is gone since: the cases of ConnectMailboxByServers say it, in the operations suite).

The migration is one statement, the unique index on `accounts (email)`, with the old index dropped. It is its own check: on a database holding a duplicate it fails, the migration is taken back whole, and the server does not start. To verify when it is written: that the address named in PostgreSQL's error detail does not reach a log.

During an upgrade, a server of the previous version lets the cross-organisation case through its own check and meets the index: a 500 where a 409 is due, for as long as both versions run.

A mailbox held by the wrong organisation is released by that organisation, or by the operator, where it does not pass to who contests it (3a).

### What this means for the coverage to write first

| Area | Routes | Later | Specify now |
| --- | --- | --- | --- |
| Emails, sorting, replying | `/emails…` | Unchanged within an organisation; an email may later say which organisation it is of | Fully |
| Attributes, prompts | `/attributes…`, `/prompts…` | Unchanged | Fully |
| Boards | `/boards…` | Unchanged within an organisation; a board without organisation is an addition | Fully |
| Mailboxes | `/mailboxes…`, `/oauth…`, `/mail/host` | Unchanged, but for connecting an address held elsewhere | Fully; the address connected in another organisation since 2b was built |
| Settings | `PUT /settings`, `PUT /organization`, `GET /me` | `GET /me` gains the list of the person's organisations; nothing is removed | Fully |
| Getting in | `/public`, `/auth/login`, `/auth/logout`, `/auth/second-factor`, `/auth/password…` | Unchanged | Fully |
| Creating an organisation | `POST /auth/signup` | Unchanged for a new person; an existing person will use another route | Fully |
| Invitations | `POST /invitations`, `/invitations/check`, `/invitations/accept` | Change: an address that already has an account may be invited, and accepts without choosing a password | The happy path only; not "no member has this address" |
| Members, as administrators manage them | `GET /members`, `PUT /members/:id` | Unchanged: roles stay per organisation | Fully |
| | `DELETE /members/:id`, `POST /members/:id/password-reset`, `DELETE /members/:id/second-factor` | Change: an administrator ends a membership, and loses the two powers over a person's credentials | Lightly, or not at all |
| Leaving | `DELETE /me`, `DELETE /organization` | Change in what they take with them: a person outlives an organisation they were not alone in | The refusals; the success lightly |

The same split holds for end-to-end tests of the interface: the Users screen, the invitation page and the header naming the organisation will move; the boxes, the boards, the reply area, the mailboxes and the settings will not.

The black-box suite needed a start state of its own before it could specify anything that writes. It has one: see [`tests/operations`](../tests/operations/README.md).

## 3. How the feature is built afterwards

In an order where each step ships alone.

### 3a. The contest for a mailbox

Built: [decision 0032](decisions/0032-a-contested-mailbox-passes-to-who-proves-it.md) says it as it is, and what it changed of the plan below.

ConnectMailbox, when the address is already connected and the credentials given work, tries the credentials held:

| The credentials held | Outcome |
| --- | --- |
| Refused by the provider | The mailbox passes to the newcomer's organisation. |
| Work, and the newcomer's organisation is the older | The same. |
| Work, and the holder's organisation is the older | Refused, as now. |
| Cannot be tried | Refused; nothing changes hands. |

Passing means the old mailbox is disconnected, with everything kept from it, and a new one connected. Several servers share the database: the passing is one transaction, decided there. No route changes: the same request is answered 201 where it was answered 409.

Two things were found in building it, which the table does not say. The credentials given prove a mailbox, and not the address typed beside them: the contest is held only for who was let in to the very mailbox held, by a sign-in at its host, or at the same incoming server and as the same user. And a mailbox the member may already use is renewed, never contested.

### 3b. Two gates, before anyone has a second membership

Built: [decision 0033](decisions/0033-an-administrator-acts-on-a-membership.md) says it as it is. The two powers over a person's access are kept for a person whose only organisation is the administrator's.

- **Administrators act on memberships, not on persons.** DeleteMember ends a membership; the person goes only when it was their last. ResetSecondFactor and CreatePasswordResetLink go, or are kept for a person whose only organisation is the administrator's: otherwise an administrator of one organisation resets a password and enters another.
- **Deleting an organisation spares its people.** DeleteOrganization removes memberships, and a person only when none is left. DeleteOwnAccount refuses while the person is the last administrator of any of their organisations.

Then the old columns went: `users.org_id` and `users.role`, the trigger, in a migration of their own ([decision 0034](decisions/0034-a-person-says-no-organisation.md)).

### 3c. Several memberships

Built: [decision 0035](decisions/0035-a-browser-acts-in-one-organisation-at-a-time.md) says it as it is. Joining with an account one has is an operation of its own, JoinOrganization, beside AcceptInvitation, which stays for who has none.

| Operation | Change |
| --- | --- |
| InviteMember | The address may already have an account; it may not already be a member of this organisation. |
| AcceptInvitation | By someone signed in under that address: a membership is added, no password is chosen. |
| CreateOrganization | Also by a person already signed in: a new route, the sign-up unchanged. |
| SignIn | The session opens in the organisation the person last acted in. |
| New: choose the organisation acted in | Changes `sessions.org_id`, among the person's memberships. |
| New: leave an organisation | A person ends their own membership; not its last administrator. |
| `GET /me` | Also lists the person's organisations and their role in each. |

One browser acts in one organisation at a time, since the session carries it; two tabs in two organisations would need the organisation in the address of every route, which is the alternative not taken.

### 3d. Looking across organisations — open

The plan was a board of no organisation:

- A board may have no organisation: it is then personal, and can never be shared.
- Its emails are those of every mailbox the person may use, in any of their organisations: `mayUse` in its wider form.
- Any operation on an email takes its organisation, its key, its prompts and its attributes from the email's mailbox. The session's organisation is not consulted.
- No session "above" the organisations is needed: such a board is reachable from wherever the person is.
- Conditions on status, mailbox, sender, keywords, age and attachments mean the same everywhere and work at once.
- A selection across organisations is acted on organisation by organisation.

It was built once, specification, server and interface, and withdrawn before it was released. What building it showed:

- **The third line costs more than the plan says.** Every clause of the operations on an email is said through what the requester is listed, in the organisation they act in. And reading or answering an email needs the prompts, the attributes, the members, the key and the way of writing of its organisation: each an observation that means "in the organisation my session acts in" ([decision 0031](decisions/0031-a-session-says-which-organisation-it-acts-in.md)). An email handled from another organisation needs each of them a second time, named by the email: the organisation in the address of the routes, which [decision 0035](decisions/0035-a-browser-acts-in-one-organisation-at-a-time.md) did not take.
- **Without the third line, the board lists what cannot be opened**, and the interface made up for it: opening an email chose its organisation for the person, and a selection was acted on by choosing each organisation in turn. The organisation a browser acts in, which is also where the person next signs in and what their other tabs act in, changed because a list was read. Nobody had asked for that, and it is why the step was withdrawn.
- **A condition on an attribute kept the emails of one organisation**, silently, an attribute being of one: 3e, met sooner than planned.

What is to be said first is what a person of several organisations needs to see of them at once, and whether they act from there. The candidates, from the least:

- Nothing but choosing the organisation worked in, as built; perhaps with what waits in each said beside its name.
- A list across organisations that is only read, each email leading to its organisation at the person's word.
- Emails handled from wherever they are listed: the operations reach across, and the organisation is in the address or taken from the email. This is what would reverse decision 0035.

Nothing built depends on the answer. A board names its organisation until a board of none is wanted: `boards.org_id` is made nullable by a migration then, and not before.

### 3e. Attributes across organisations — open

Each organisation owns its attributes and their values ([decision 0014](decisions/0014-the-priority-is-an-attribute-of-the-organisation.md)). "Urgent, in all my organisations" has no meaning yet. The candidates: a filter naming one attribute per organisation; attributes of the person, mapped to each organisation's; or nothing, and such boards filter on facts and status only. This is a product question, and nothing above depends on its answer.

## Order

1. A start state for the black-box suite, then the coverage of the table in section 2.
2. A mailbox connected once (2b): built.
3. Person, membership, session (2a): built, and every specification passed unchanged.
4. The contest (3a): built.
5. The gates (3b): built.
6. Several memberships (3c): built.
7. 3d and 3e, once the product's owner has said what a person of several organisations sees of them at once.
