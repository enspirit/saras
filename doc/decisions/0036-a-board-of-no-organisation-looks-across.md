# 0036 — A board of no organisation looks across, and an email is handled from its organisation

## Context

A person is a member of several organisations, and a browser acts in one at a time ([decision 0035](0035-a-browser-acts-in-one-organisation-at-a-time.md)). What they want next is to look across: one list of what is to handle, wherever it arrived. [The brief](../multi-organisation-brief.md), 3d, planned a board with no organisation, and that any operation on an email would take its organisation, its key, its prompts and its attributes from the email's mailbox, the session's organisation not being consulted.

Building it showed what that second part costs. Every clause of the operations on an email is said through what the requester is listed, which is of the organisation they act in. And reading or answering an email needs, beside the email, the prompts, the attributes, the members, the key and the way of writing of its organisation: each an observation that means "in the organisation my session acts in" ([decision 0031](0031-a-session-says-which-organisation-it-acts-in.md)). An email reachable from another organisation would need each of them a second time, named by the email.

## Decision

**A board may be of no organisation** (`boards.org_id` null, migration `0013`; `across` in what CreateBoard and EditBoard are given, and in what a board is told as). It is its owner's alone: never shared, `400 boards.acrossNotShared`, which the database also holds. Its owner sees it in whichever organisation they act; nobody else does.

**It shows the emails of every mailbox its owner may use, in any organisation they are a member of**: "may use a mailbox" in its wider form, theirs or shared, in an organisation of theirs. It counts them, and TryBoardFilter tries a filter the same way when it is said `across`. Every email, on any list, says the organisation of its mailbox by its number (`organization`).

**An email is handled from its organisation.** No operation on an email changed: one of another organisation is not found, as before, until the person chooses to act there. The interface does it for them: opening, on such a board, an email of another organisation chooses that organisation (ChooseOrganization), and the application starts over at the same address, which the board still answers. What is then read and written is of the email's organisation, by what was already true of every route.

**Several emails are acted on in the organisation acted in.** CorrectSortingOfSelection, given all of such a board or emails ticked on it, changes those of the organisation the session acts in and leaves the others. The interface asks organisation by organisation, each chosen in turn, and comes back where it was. No attribute is set on a selection of such a board: an attribute is of one organisation.

**A condition on an attribute keeps the emails of the attribute's organisation**, an attribute being named by its number, which no other organisation has. The form offers those of the organisation acted in, and keeps what the filter says of another's. Conditions on where an email stands, its sender, its words, its age and its attachments mean the same everywhere.

**A tab follows its browser.** When a tab comes back to the front and the browser acts in another organisation than the one it shows, the application starts over there.

## Alternatives

- **Operations on an email reach across**, as the brief had it: the organisation is that of the email's mailbox. The server's part is small (the actor is seated again where the email is). The specification's is not: what each operation leaves is said of what its requester is listed. And the interface would need the prompts, the attributes, the members and the settings of another organisation than the one acted in: the organisation in the address of those routes, which decisions 0031 and 0035 did not take.
- **The selection reaches across on the server.** Correcting one email would then be refused where correcting it as a selection of one is done.
- **Refusing, on such a board, a condition on an organisation's attribute.** It means something, and a board made in one organisation would be refused its own conditions when changed from another.
- **Such a board for who has several memberships only.** One more rule, for a board that shows the same as a personal one to who has a single organisation.

## Consequences

- **Opening an email may change the organisation the browser acts in**, and with it where the person next signs in ([decision 0035](0035-a-browser-acts-in-one-organisation-at-a-time.md)). The menu says where they are, and a line says so when it changes.
- While a selection is acted on across organisations, the browser acts in each in turn: another tab that asks for something at that moment asks it of that organisation. A failure midway leaves what was done done, and the browser back where it was.
- A board of no organisation outlives a membership: it then shows what the other organisations leave. It goes with the person.
- The 200 most recent emails of such a board are of all the organisations together.
- What 3e asks is not answered: "urgent, in all my organisations" is said one attribute at a time, or not at all.
- Held by `test/integration/boards-across-organisations.test.ts`, and in [the operations suite](../../tests/operations/README.md) on the Background `test/across`.

## What would reverse it

People who answer from such a board all day and are slowed by the change of organisation, or who need two organisations side by side: the organisation would then be in the address of the routes, and an email handled from wherever it is listed.
