# 0038 — The domain is cut as the specification is

## Context

[The specification](../../tests/operations/specification/) is cut in modules: access, mailboxes, attributes, emails, boards, prompts, sorting, replying, settings, administration. Each says its operations, its observations and, where it keeps something, its state (`state.yml`).

The server followed it in part. Its operations were in areas named after the modules, and [its observations had joined them](0037-an-operation-says-who-starts-its-transaction.md). The state was apart, in one folder for the whole domain, `src/domain/state/`, sixteen files that every area read: what a module keeps was found by knowing the tables, not by opening the module. One area, `retention/`, was no module at all: the specification says `ErasePastRetention` of the emails. And one operation, `FetchEveryMailbox`, was declared in the file of another.

## Decision

**The areas of `src/domain/` are the modules of the specification**, and nothing else is one. An operation and an observation are in the area of their module, each in a file named after it.

**A module keeps its state**: what its `state.yml` declares is read and written in `src/domain/<module>/state/`, and every statement of the server is in one of these folders.

| Module | Its `state/` keeps |
| --- | --- |
| access | organisations, members and their memberships, sessions, invitations, links to choose a password, second factors; and what a member and an organisation chose (`settings.ts`), which the module settings changes |
| mailboxes | mailboxes |
| attributes | attributes |
| emails | emails, their proposals and their replies; the emails of a box, and those of a selection as they are changed together |
| boards | boards; and a view, which is a board or a box, as conditions on emails |
| prompts | prompts |
| administration | what the figures of the installation are read from |

**A module that declares no state has no `state/`**: sorting, replying and settings change what emails and access keep, and ask their state for it, as the specification says of emails: "what sorting and replying change is held here".

**Two folders are shared and are no module**: `computations/`, the pure decisions, and `model/`, the rows as they are kept.

`test/unit/operations.test.ts` holds the three: the areas are the modules and the two shared folders; each operation and observation is in its module, in its file; an area has a `state/` exactly when its module has a `state.yml`. `test/unit/statements.test.ts` holds that no statement is elsewhere.

## Alternatives

- **One `state/` for the domain**, as it was. One place to look for SQL; but it grows with every module, and says nothing of which module keeps what. Not kept.
- **A state per table**, wherever the table is used most. It is what the single folder already was, by file. Not taken: the specification already says who keeps what.
- **The modules also ordered as the specification orders them**, an area importing only those before it. The order of the specification is that of its types, each declared before it is named; what an operation does crosses it, and rightly: fetching a mailbox (mailboxes) keeps emails, sorts them and prepares proposals (emails, sorting, replying), and an organisation is furnished with its first attributes and prompts when it is created (access). Not taken. One arrow was removed on the way, since nothing required it: emails no longer rely on boards, a box's conditions being a computation and a view the boards' own.
- **`computations/` and `model/` cut by module too**. The specification has its functions and predicates per module, and a computation is often one module's. Not done here: several are shared (`given.ts`, `search.ts`, `contest.ts`), and the rule that a computation is pure and tested by a table of cases is held on the one folder. It is the next step if the folder grows.

## Consequences

- To see what a module keeps and does, one opens one folder, as one opens one folder of the specification.
- An area reads the state of another by naming it: `../emails/state/emails.ts` in an operation of sorting says that sorting changes what emails keep.
- A new module of the specification is a new area; a new state variable goes in the `state/` of the module that declares it, and a module that starts keeping something gets a `state.yml` and a `state/` together.
- `retention/` is gone: `ErasePastRetention` is the emails'. `FetchEveryMailbox` has its file.

## What would reverse it

- The specification being cut otherwise: the areas follow.
- A state that two modules declare, or that none does: the table above then no longer answers where it goes, and the question is the specification's first.
