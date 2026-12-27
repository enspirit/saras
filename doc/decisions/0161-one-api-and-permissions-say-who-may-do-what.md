# 0161 — One API, and permissions say who may do what

> **Supersedes, in [0160](0160-an-ai-agent-reads-one-board-with-a-key-of-its-own.md)**, the routes of its own an agent had, the operations behind them, and what they left out of an answer. What a key is, who makes one, when it opens and what it lets do stand.

## Context

An AI agent had an API of its own, `/api/agent`: six routes, and six operations that did for a key what others did for a session. A route knew one or the other, so that a new route was shut to keys. The product owner refused that: one API, and a permission system that checks who is allowed to do what, in the place of routes set apart. What a caller may do was said in two ways already: `for: 'administrators'` on some routes, and a guard per kind of caller.

## Decision

**There is one API. A request says who asks, by a session or by a key; a route says the one permission it needs; one function says whether who asks has it.**

- **Who asks** is found in one place (`src/tooling/http/requester.ts`) and is the same actor for every operation: the member, their membership, the organisation, and the key when it is not a session.
- **What a route needs** is written beside it (`needs`, in `src/tooling/http/route.ts`): `read`, `propose`, `setValues`, `use`, `administer`, `operate`. One that says nothing needs `use`: to use saras as oneself.
- **Who has what** is one pure function (`src/domain/access/computations/permissions.ts`). A member has the first four, an administrator `administer`, an operator of the installation `operate`. A key has `read` and `propose`, and `setValues` when it names attributes; never `use`, whoever made it. A route made later is so shut to keys until it says otherwise.
- **What is reachable is held under the operations, not by the route.** A key keeps to its board where the emails are read (`src/domain/boards/computations/within-board.ts`, asked by the state of the emails): a thread, an email, a file, a count or a search outside it does not exist (404), by whatever operation. A key is told one board, its own, and one key, itself.
- **ProposeReply is an operation of everybody**: a reply written outside saras is put forward as a proposal, by an agent or by a member.
- **An answer is the same for all.** What an agent is spared to save its context, the history an email repeats, the keys of values, is the command-line tool's to leave out (`software/saras/cli/shortening.ts`).

## Alternatives

- **Routes for agents only** (0160). They cannot open more than what is written for them; but each is a second way to do what one does already, to be specified, tested and kept the same.
- **A table of permissions in the database**, roles an administrator composes. Nobody asked for one, and there are two kinds of member. The day it is asked for, `permissionsOf` reads it, and no route changes.
- **A permission checked by each operation** as it runs. The clock and the server run operations with nobody behind them, and an operation that forgets the check is open; a route that forgets is shut to keys.
- **Fewer fields told to a key.** Two answers to one question, again.

## Consequences

- An agent is told what a member is of an email of the board: who got a blind copy of what the mailbox sent, and the draft a member is writing, which its own routes left out. The command-line tool prints neither.
- The specification loses six operations and gains ProposeReply. The cases of an agent are in the operations it shares with a member; `Assistant` is an agent that `Member` includes.
- A test asks every route with a key and holds the list of those that answer (`test/integration/an-agent-with-a-key-to-a-board.test.ts`): opening one more is a line there, and its confinement is to be shown beside.
- The routes of the software (`/api/software`) keep their token: nobody of an organisation is behind them, so that no actor and no permission is.
- The schema does not change. `/api/agent` was in no release.

## What would reverse it

An operation given to keys whose reading does not go through the state of the emails, found to have told something outside a board: what a key reaches would then be held in the database itself, by row.
