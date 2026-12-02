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

**What saras changed without it.** `EmailsOfBoard` and `FilterTried` say `[EmailSummary]`.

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

## O10 — Scenarios: a chain of operations, and what eventually holds

**Status**: idea.

**What saras needs.** A case is one call from a Background, and a clause is of the state right after it ([decision 0027](../decisions/0027-what-is-left-to-be-done-is-in-the-state.md)). Two things no case says:

- **A chain.** That the state one operation leaves is one the next starts from: a folder is chosen, the software fetches the mailbox, a member sorts an email of it. The postconditions are only ever checked from the states a seed holds, and [what no Background holds yet](../../tests/operations/README.md#status) (an email with a proposal, a rule changed after the fetch) is said by no case.
- **What happens later.** Where the server fetches on its own (`SYNC_INTERVAL_MINUTES` not 0), choosing a folder has the mailbox fetched, a moment after the answer. A postcondition must not say it, and nothing else can: it is held by an integration test of the server (`a-mailbox-to-fetch.test.ts`), and the trigger of FetchMailbox is read, not checked ([O8](#o8--what-triggers-an-operation-says-its-formaldef)).

webspicy said the second in a postcondition written in Ruby, which made calls of its own. That is not asked: a postcondition and the `and` of an example stay of the state right after the call.

**What is asked.** A third thing a suite says, beside its operations and their cases: **scenarios**, in `specification/scenarios/`, a directory that is no module and that `system.yml` does not list. One file per scenario. It reads as Gherkin does, and every sentence of it is one of three things: an operation called, a clause of the state right after that call, or a clause that eventually holds.

```yaml
# specification/scenarios/a-mailbox-is-fetched-once-its-folder-is-chosen.yml
name: A mailbox is fetched once its folder is chosen
description: >-
  Choosing the folder fetches nothing: it leaves the mailbox to be fetched, which the
  software then does, and its emails are there for the members to sort.
given: test/unfetched                    # Given: a Background, set once

steps:
  - when: an administrator has the inbox watched         # When: an operation, called
    as: admin
    call: ChooseWatchedFolder
    input: { id: 1001, folder: INBOX }
    then: 200                                            # Then: its answer,
    and:                                                 # And: the state right after it
      - description: nothing is fetched yet
        formaldef: count(emailsTold) == 0

  - when: the software fetches the mailbox
    name: fetch
    as: software
    call: FetchMailbox
    triggered by: the mailbox watches a folder, and was not fetched since it does, or since saras was given access to it again
    input: { id: 1001 }
    then: 200
    and:
      - description: the twenty emails of the inbox are brought in
        formaldef: output.fetched == 20

  - when: a member says of one that is to handle that it needs no reply
    as: member
    call: MarkNoReplyNeeded
    input: "{ id: first(standing(emailsTold, 'needs_reply')).id }"   # Elo, of the state the chain has reached
    then: 200
    and:
      - description: of the emails that fetch brought in, one less is to handle
        formaldef: >-
          count(emailsTold) == steps.fetch.output.fetched
          && count(standing(emailsTold, 'needs_reply')) == count(standing(old.emailsTold, 'needs_reply')) - 1
```

And what happens later, on a stack whose server fetches on its own:

```yaml
given: test/unfetched
steps:
  - when: an administrator has the inbox watched
    as: admin
    call: ChooseWatchedFolder
    input: { id: 1001, folder: INBOX }
    then: 200
    and:
      - (x) it is to be fetched anew - it has no last fetch
    eventually:                                          # Then eventually
      - description: the software fetched it, and its emails are there
        formaldef: mailbox(1001).lastSyncAt != null && count(emailsTold) == 20
    within: 15s
```

- **A step is a case, where the chain has arrived.** `when`, `input`, `then`, `for` and `and` are those of an example or a counterexample; `call` names the operation and `as` the actor, since the Background is the scenario's. Everything a case checks is checked of each step: the input and the answer against their types, the preconditions of the operation in the state the chain reached, every `DomPost` and `ReqPost`, the `and`. `old` is the state right before that step's call. A step that is refused (`then: 400 boards.nameRequired`, `for:` the precondition) changes nothing, as a counterexample.
- **The short form of a step** is its sentence alone, `- when: <the when of an example>`: the actor, the input and the answer are that example's, as a clause takes its formaldef from the condition that says the same sentence. So a scenario may be prose only, where the examples and the conditions already say its sentences.
- **A step may be named**, and what it was given and answered is then read by the steps after it: `steps.fetch.output.fetched`, in a formaldef or in an `input`.
- **`eventually` is the one thing that waits**, and is said in a scenario alone: under an operation's example it keeps the file from being read. Its sentences are clauses, in [the forms of a sentence](https://github.com/enspirit/opspicy/blob/main/doc/suite.md#the-forms-of-a-sentence), read as the `and` is (`old` and `output` are the step's), of a state observed again and again: only what their formaldefs read is asked for, at a growing interval, until they all hold of one same observation or `within` has passed. `within` is the step's, or the configuration's (`eventually: { within: '10s' }`). A run tells how long it took, and when it failed what was last seen. The next step starts from the state then observed.
- **`triggered by`** says a `ReqTrig` of the operation called, in its words: its formaldef is checked of the state before the call. It is the trigger checked that O8 left for later: the state the step before leaves is one the software acts on.
- **A scenario stops at its first step that fails**: the steps after it are told as not run. Its Background is set once, and each actor is signed in once.
- **Around it**: `--check` reads the scenarios as it reads the cases (an operation, an actor, a sentence or a name of `steps` that names nothing keeps the file from being read); a run takes them after the cases, or alone (`--scenarios`, and by name); `--fast` leaves out their `(+)` sentences; the explorer has them under The tests, and each operation links to the scenarios that call it.

What is not asked: a sentence that takes parameters (`a member makes a board named "Invoices"`), a clause said with no call before it, and a clause that must hold all along a wait. A step that differs from an example says its own input.

**What saras changes once it is there.** `tests/operations/specification/scenarios/`, with the chains above and those that reach what no Background holds; decision 0027's "nothing checks a trigger yet" goes. The scenarios that say `eventually` need a stack whose server fetches on its own, which the stack under the suites is not: either a second stack for them, or `SYNC_INTERVAL_MINUTES` set there and the cases told apart from it. That choice is a decision of its own, and "the suite waits for nothing" then reads "a case waits for nothing".
