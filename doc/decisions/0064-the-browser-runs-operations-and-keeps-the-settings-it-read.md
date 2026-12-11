# 0064 — The browser runs operations, and keeps the settings it read

## Context

The log says what the server does ([0062](0062-the-log-says-what-the-server-does-as-events.md)), and it said this: every board shown asked for the prompts and the mailboxes of the organisation again, and the pages of the settings for its attributes, though nothing had changed since the page before. Three lists that change when an administrator works in the settings, a few times a month, were read at every click of every member.

The browser had no place to say that something had changed. A page called a function of `web/api/`, which made a request; that a prompt created makes the list of prompts untrue was nobody's to know. The server has had that place since [0037](0037-an-operation-says-who-starts-its-transaction.md): an operation is an object, and what every operation needs is written once, in what runs it.

## Decision

- **An operation is an object in the browser too** (`web/operation.ts`): `operation({ name, forgets, call })`, where `call` asks the server. Every request that changes something is one, declared in `web/api/`, under the name the specification gives it. What only reads stays a function.
- **A page runs an operation, it does not call it**: `run(sendReply, emailId, reply)`. `run` is the one place every change of a member goes through.
- **The browser keeps three lists** (`web/kept.ts`): the attributes, the prompts and the mailboxes of the organisation it acts in. A reading is asked of the server once, and answered from what was kept after that; two pages asking at once share one request.
- **An operation says what it makes the browser forget**, and `run` forgets it once the operation has run, refused or not. The operations on attributes forget the attributes, and the prompts, which name their values; those on prompts, the prompts; those on mailboxes, a fetch included, the mailboxes; a member's own name, the attributes, of which a member may be a value. What changes who is signed in, where they act or who is a member forgets everything, and so does starting the application over. The day's work (sorting, replying, boards) forgets nothing.
- **A reading is kept five minutes at most.** The server fetches the mailboxes by itself, and a board says when the last fetch was: it is not said wrong for longer. It is also when a colleague's change is seen at the latest.
- **What a colleague changed is otherwise seen on a reload.** Nothing tells a browser of what another did.

## Alternatives

- **Forget by the address of the request**: any `POST`, `PUT` or `DELETE` outside the day's work forgets everything, decided in the one function that makes requests. Built first: no operation can omit to say what it changes. Rejected for what it cannot become: it knows a path, not what was done, and offers nothing to hang anything else on.
- **Keep operations as functions that forget inside themselves** (`operation(…)` answering a function). No page would have changed. Rejected: nothing would tell an operation from a reading where it is used, and what runs them would be hidden in each.
- **A library that keeps what was read** (a query cache with keys and stale times). Rejected: three lists, one rule.
- **Ask the server whether the list changed** (`ETag`, `If-None-Match`). The server would still be asked at every page, and would still read the list to say it did not change.
- **Keep them in the browser's storage, across reloads.** Rejected: a reload is how a member sees what a colleague changed, and what an organisation says of its mailboxes would stay on a machine after its member signed out.
- **Keep the boards of the menu and who is signed in the same way.** Not taken: they carry counts and rights that change with the day's work.

## Consequences

- A change by a colleague, an administrator's included, is seen five minutes later at most, or on a reload: a prompt deleted elsewhere may be offered until then, and the server refuses it.
- An operation that says nothing of what it changes leaves a list untrue for five minutes. A test holds what can be held: an operation of the module of a kept list forgets that list (`test/unit/browser-operations.test.ts`).
- What is kept is one object for every page: a page that changed it in place would change it for the others.
- Another tab of the same browser is a colleague: it is told nothing.
- `run` is where what every operation needs will go. Taking back what was just done is the first candidate: an operation would say its `undo`, another operation given what the first was given and answered, and `run` would keep the last one run; nothing of it is built.

## What would reverse it

Members acting on settings a colleague changed minutes before, often enough to be told of: the server would then tell the browsers of an organisation that its settings changed, and the five minutes would go. Or operations in the browser staying what they are today, a name and a list to forget, with nothing more ever written in `run`: the first alternative would do with less.
