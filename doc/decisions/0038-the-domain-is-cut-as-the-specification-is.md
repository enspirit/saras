# 0038 — The domain is cut as the specification is

## Context

[The specification](../../tests/operations/specification/) is cut in modules: access, mailboxes, attributes, emails, boards, prompts, sorting, replying, settings, administration. Each says its operations, its observations and, where it keeps something, its state (`state.yml`).

The server followed it in part. Its operations were in areas named after the modules, and [its observations had joined them](0037-an-operation-says-who-starts-its-transaction.md). The state was apart, in one folder for the whole domain, `src/domain/state/`, sixteen files that every area read: what a module keeps was found by knowing the tables, not by opening the module. So were the pure decisions, twenty-five files in `src/domain/computations/`, though the specification says the functions and the predicates of each module with it. One area, `retention/`, was no module at all: the specification says `ErasePastRetention` of the emails. And one operation, `FetchEveryMailbox`, was declared in the file of another.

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

**A module decides for itself**: its pure decisions are in `src/domain/<module>/computations/`, each a table of inputs and outputs. A computation reads no state, runs no operation, reaches neither the database, a mailbox nor the LLM, and waits for nothing. One that several modules use is the module's whose notion it is, and the others name it: the conditions put on emails are the emails' (`emails/computations/conditions.ts`), which a board's filter and a search both write; the values by attribute are the attributes', which a board and a prompt both keep.

**What is no module is shared, and is little**: `model/`, the rows as they are kept, and beside the areas `given.ts` (what a client gave, reduced), `refusal.ts`, `operation.ts` and `world.ts`.

`test/unit/operations.test.ts` holds it: the areas are the modules, and `model/`; each operation and observation is in its module, in its file; an area holds no folder but `state/` and `computations/`, and has a `state/` exactly when its module has a `state.yml`; a computation is pure, as said above. `test/unit/statements.test.ts` holds that no statement is outside a `state/`.

## Alternatives

- **One `state/` for the domain**, as it was. One place to look for SQL; but it grows with every module, and says nothing of which module keeps what. Not kept.
- **A state per table**, wherever the table is used most. It is what the single folder already was, by file. Not taken: the specification already says who keeps what.
- **The modules also ordered as the specification orders them**, an area importing only those before it. The order of the specification is that of its types, each declared before it is named; what an operation does crosses it, and rightly: fetching a mailbox (mailboxes) keeps emails, sorts them and prepares proposals (emails, sorting, replying), and an organisation is furnished with its first attributes and prompts when it is created (access). Not taken. One arrow was removed on the way, since nothing required it: emails no longer rely on boards, a box's conditions being a computation and a view the boards' own.
- **`model/` cut by module too**. A row is what a `state/` reads, and could live beside it. Not done: seven small files of types, which the computations of several modules name; it would add arrows and no behaviour. It is the next step if they grow.

## Consequences

- To see what a module keeps and does, one opens one folder, as one opens one folder of the specification.
- An area reads the state of another by naming it: `../emails/state/emails.ts` in an operation of sorting says that sorting changes what emails keep.
- A new module of the specification is a new area; a new state variable goes in the `state/` of the module that declares it, and a module that starts keeping something gets a `state.yml` and a `state/` together.
- `retention/` is gone: `ErasePastRetention` is the emails'. `FetchEveryMailbox` has its file.
- The unit tests keep their files, named after their subjects: they import a computation from its module.

## What would reverse it

- The specification being cut otherwise: the areas follow.
- A state that two modules declare, or that none does: the table above then no longer answers where it goes, and the question is the specification's first.
