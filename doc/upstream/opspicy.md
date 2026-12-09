# opspicy — what saras asks of it

[opspicy](https://github.com/enspirit/opspicy), taken as the image `enspirit/opspicy:0.6.0` ([decision 0020](../decisions/0020-opspicy-is-a-project-of-its-own.md)). How an entry is written: [`README.md`](README.md).

## O1 — Counterexamples made from the input type, on demand

**Status**: to file.

**What saras needs.** That what is given is of the type of the operation's `input` is a precondition of every operation, said by `input:` alone: no specification states it as a clause ([decision 0021](../decisions/0021-an-input-is-refused-when-it-is-not-of-its-type.md)). Since 0.3.0 a counterexample may be `for: <the type>`, and saras writes one where a constraint the type labels with a code matters (a blank name); the rest of what the type refuses no run sends, and the refusals are held by the server's own tests only. Gap 8 of decision 0021.

**What is asked.** That opspicy makes those counterexamples itself, as it makes the ones a condition gives, but only when asked (say `ROBUST=fuzzed`, or a flag of its own), never by default: they are many, and a run stays the size the suite says.

- **From a valid example**: its Background, its actor and its input, mutated so that the input violates the type in one way, and only one: an attribute required left out, one the type does not name added, a value of another kind (a text for an `Int`, a list for a text), a list that repeats itself where the type says each once, a constraint broken (a blank text where one is refused, a number past its bound). Parameters of the path included: `{ id: first }` for `DELETE /api/boards/:id`.
- **What it checks**: the answer has the status and the type of a refusal (`400`, the suite's `refusal` of `config.ts`), and nothing changed, as of any counterexample. Where the broken constraint is labelled with a code, the code is the label; otherwise the suite says which code a type refusal has (saras: `request.invalid`).
- **How it is told**: `[from the type]`, as `[from a condition]` is, with the mutation in a few words (`.shared: a text for a Bool`).

**What saras changes once it is there.** The type refusals of `test/integration/boards.test.ts` that only stand in for these go; CI runs the fuzzed cases once, in the complete run.

## O2 — The types of an area may import those of another

**Status**: dropped. The order `system.yml` lists the modules in is the suite's to choose, and saras now lists each after those it depends on ([decision 0029](../decisions/0029-the-modules-are-listed-by-what-they-depend-on.md)): a type is declared before another module names it, and nothing is asked of opspicy.

**What saras needed.** The types of the modules are read as one text, in the order `system.yml` lists them, so a type can only use what a module before it declares. saras listed them by name, as its server read them: boards could not name `EmailSummary`, which `emails/` declares, and said `[.]`. Gap 7 of [decision 0021](../decisions/0021-an-input-is-refused-when-it-is-not-of-its-type.md#where-the-code-falls-short-of-it).

**What was asked.** Either opspicy hands Elo each `types.elo` with a loader, so that one may `import { EmailSummary } from '../emails/types'`; or Elo reads definitions whatever their order ([E4](elo.md#e4--types-that-refer-to-types-declared-after-them)).

**What saras changed without it.** `ThreadsOfBoard` and `FilterTried` say `[ThreadSummary]`.

## O3 — `--check` says when an example's input is not of its type

**Status**: to file.

**What saras needs.** Since the server refuses what does not fit an operation's input type, an example whose input does not fit it can only fail. `--check` reads the suite without a system, and says nothing of it: an example of DeleteBoard with `input: { id: first }` passes `--check`, and is found only by a run on the stack. saras holds it meanwhile with a test of its own (`test/unit/inputs.test.ts`).

**What is asked.** That `--check` checks the input of every example against the operation's `input` type, as a run already does ("the input is not a …"), and says so as a problem of the suite.

**What saras changes once it is there.** The part of `test/unit/inputs.test.ts` that reads the examples goes; `emb run lint` finds what only CI found.

## O4 — A record seen by another is named whole when it changes

**Status**: released, in 0.3.1.

**What saras needs.** After an example, 0.3.0 holds an operation to the states it controls, and names what changed under `seenBy.<actor>.` by its deepest part: `seenBy.member.me.language` is told as `me.language`, which is no state, and which no `controls:` can name. Every operation that changes `me` or `emails`, as another browser or another member sees them, fails: `"me.language" changed, which ChooseLanguage does not control`, though ChooseLanguage controls `me`. With what each operation controls said, 39 cases fail for this alone, and nothing else fails.

**What is asked.** `changed()` (`src/judging.ts`) names a state seen by somebody as the state itself is named: `seenBy.member.me`, then `me`.

**What saras changes once it is there.** `OPSPICY_IMAGE` names 0.3.1: done, and nothing else was needed.

## O5 — A browser signs in by a header as well as by its cookies

**Status**: released, in 0.3.2.

**What saras needs.** The software of the server calls its own jobs with a bearer token (decision 0022). A browser of opspicy kept cookies and an origin, and sent nothing else, so no case could be signed in as the software.

**What is asked.** `Browser.header(name, value)`: a header sent with every call, replacing one of the same name, set by a configuration's `signIn`, so that a scheme other than the cookies is a configuration's and not a suite's. A run is told of what a call sent and answered, never of what it was signed with (`test/auth-schemes.test.ts`).

**What saras changes once it is there.** Done: `OPSPICY_IMAGE` names 0.4.0, which has it; the suite's `config.ts` signs the `bearer` scheme in with `browser.header`, and `world.yml` names the scheme.

## O6 — The state is its state variables, whatever shows them

**Status**: released, in 0.4.0, without its part on what an operation controls: 0.4.0 removed `controls` and `monitors`, and nothing says what an operation changes any more. The suite was upgraded by `opspicy upgrade`, and its clauses that said that nothing else moved went with it ([decision 0024](../decisions/0024-what-an-operation-controls-says-that-nothing-else-moved.md)).

**What saras needs.** `state.yml` said the routes of the state and, apart, the relations of the database: `boards` and `db.boards`, `members` and `db.users`, `mailboxes` and `db.accounts` were two sources of state each, where saras keeps one. What an operation controlled was a list of routes, `controls: [mailboxes, boards, emails]`, which let it change any email where it changes one; and it was derived from what a case says as well as from the clauses. A relation was no state, so a row that changed was held against nothing.

**What is asked.** One list of state variables, each with what observes it (`web`, `db`), a collection with its item (`board(id)`); a variable named as narrowly as it is read or changed (`boards`, `boards(*).count`, `board(input.id)`, `email(input.id).status`, `me.language`), a key that gives a list naming each of them; what an operation monitors and controls derived from its clauses alone; what changed told by its name and held against what the operation controls, in the database as through the front door, a column under the attribute it is (`filter_json: filter`); and the fast run asking for what a case touches.

**What saras changes once it is there.** Done: `state.yml` is one list (`db.users` is `db.members`, `db.accounts` is `db.mailboxes`, the emails and what each box counts are two states of one route); the functions that read one item are the items of their states; and `opspicy upgrade` took the `controls` of the operations out. `OPSPICY_IMAGE` names 0.4.0, which is released.

## O7 — A run that reads the database by key

**Status**: idea.

**What saras needs.** The complete run reads every table whole, before and after every case, to say that nothing else changed; the fast run reads nothing behind the front door. A clause marked `(+)` is therefore checked by the long run alone.

**What is asked.** A run between the two: every clause, `(+)` included, with each case observing what it reads, the database selecting the rows of those keys, which opspicy 0.4.0 can do and no run asks of it. It says nothing of what else changed, and nothing says it any more.

**What saras changes once it is there.** A task beside `FAST=yes`, for the clauses that read the database while an operation is being written.

## O9 — The explorer's API from a container, at the operator's choice

**Status**: released, in 0.7.1: `--allow-api-on-any-host`, the operator's word that the stack's database may be emptied, lets `serve --api` listen on any address.

**What saras needs.** The explorer's runs from its page on the development stack (decision 0028), where `serve --api` refused any host but loopback, which a container cannot publish.

**What saras changes once it is there.** Done: `docker-compose.devel.yml` serves the API from the `operations` container with `--api --allow-api-on-any-host`, and `OPSPICY_IMAGE` names 0.7.1.

## O8 — What triggers an operation says its formaldef

**Status**: released, in 0.4.0.

**What saras needs.** An operation that leaves work to be done leaves a state that says so, and another operation, the software's, does it ([decision 0027](../decisions/0027-what-is-left-to-be-done-is-in-the-state.md)). That the postcondition of the first implies what triggers the second is only there to read when both are said in the same state variables, and opspicy did not read a `ReqTrig` that had a formaldef.

**What is asked.** A `ReqTrig` may say its formaldef, of the state before the operation is performed: read as a precondition is, monitored, and told. And, later, a trigger that is checked: a case of the first operation showing that the state it leaves is one the second is triggered by.

**What saras changes once it is there.** Done: FetchMailbox says `mailbox(input.id).folder != null && mailbox(input.id).lastSyncAt == null`. `config.ts` says no `atRest` any more.

## O10 — A value only code can make, given to a case

**Status**: idea.

**What saras needs.** A second factor is the code of the moment of an authenticator app: six digits made of a secret and the time (RFC 6238), good for half a minute. The suite knows the secret, which a Background plants, and cannot say the code: the `input` of a case is data, or an expression in Elo over the world and the state, and neither computes an HMAC nor reads a clock. So GiveSecondFactor is specified by a recovery code, which is a text the world tells, and what only a code of the moment shows is told and left to the integration tests ([`tests/operations`](../../tests/operations/README.md)): that it is accepted, once; that the first one makes the proposed secret the member's and tells their recovery codes.

**What is asked.** A way for the configuration to give the world a value it makes when the case runs, as it gives a browser its cookie: a function of `config.ts` by a name (`world.codeOfTheMoment(secret)`, or a member of `world` computed at each case), which a formaldef and the `input` of a case call. What it is made of is the suite's own; opspicy only calls it.

**What saras changes once it is there.** `config.ts` computes the code of the secret of `test/second-factor`; GiveSecondFactor gains the examples of a code of the moment and of the first one, and the clauses they check.

## O11 — Reading the suite costs the same whatever a run asks for

**Status**: idea.

**What saras needs.** On the stack without containers ([`world/local`](../../world/local/README.md)), a run narrowed to one operation is the loop of who writes its specification: the stack is up in a second or two, the cases of one operation take less than one, and opspicy 0.7.1 takes about thirteen seconds before the first case, reading the 93 specifications. `O` narrows what is run, not what is read, and `opspicy explorer` pays the same again. A profile of `opspicy --check` on this suite puts most of it in Elo's type checker, a third in one function that parses the key of a signature (`parseSignatureKey`).

**What is asked.** That a narrowed run costs what it asks for: the meaning of a clause made when a case needs it, or only for the operations `O` keeps (and what they refer to), or kept from one run to the next while its file has not changed. And, in Elo, the signatures of the standard library parsed once. Either would do.

**What saras changes once it is there.** Nothing but the version `.env.commons` names; the note in the Status of `world/local` goes.
