# 0029 — The modules of the specification are listed by what they depend on, and each says its own words

## Context

The specification is in modules, which `system.yml` lists ([`tests/operations`](../../tests/operations/README.md)). A review of it found boundaries that followed no subject:

- **The order was the alphabet's.** opspicy reads the types in the order `system.yml` lists the modules, but the server sorted the directories by name, so the list had to be by name too. A type was then at home where the alphabet let it be read: `ValueSetOnSelection` said `selection: .`, since `attributes` came before `emails`; `EmailsOfBoard` said `emails: [.]` (gap 7 of [decision 0021](0021-an-input-is-refused-when-it-is-not-of-its-type.md)).
- **`emails` said the words of two others.** Twelve of its seventeen conditions were said by `replying` alone and two by `sorting` alone, with the types of sorting; `sorting` had no file of its own.
- **Giving an email a value was in two modules.** Where an email stands is its value for the attribute "Stands in": correcting it was `sorting`'s, setting any other value `attributes`', and each said the selection of several emails in its own words, with its own dependency on `boards`.
- **`members` held a state and no operation**: every operation on a member was `access`'s, which held the invitations while their types were in `members`.
- **`access` and `settings` depended on each other**: `me`, held by `access`, was told as the `Profile` of `settings`, and ChangePassword said two conditions of `settings`.

## Decision

- **`system.yml` lists each module after those it depends on**: `utils`, `access`, `mailboxes`, `attributes`, `emails`, `boards`, `prompts`, `sorting`, `replying`, `settings`. The server reads the types in that order, from that list (`src/tooling/specification.ts`), as opspicy does. A type names what it means: `[EmailSummary]`, `Selection`.
- **`sorting` is what an email is given**: where it stands and its value for an attribute, of one email or of several, by a member or by a rule applied again. SetEmailAttribute, SetAttributeOfSelection and SortAgainByRule are there, with their types and conditions, and what is said of a selection is said once. `attributes` is what an administrator defines. The code follows: the two operations are in `src/domain/sorting/`.
- **A condition is in the module that says it.** `emails` keeps its state, what an email is told as, and the three conditions sorting and replying both say.
- **`members` is part of `access`**, and so is what a member is told of themselves (`Profile`, `Organization`, `Writing`), beside `me`. `settings` depends on `access`, and not the other way.

The proposals and the replies stay states of `emails`: ReadEmail tells an email with them, so `emails` would depend on `replying` if it held them, and `replying` on `emails`.

## Alternatives

- **A module `selection`**, for the two operations on several emails. Three modules would then give an email a value: one corrected in `sorting`, one valued in `attributes`, several in `selection`.
- **The types of the selection in `sorting`, SetAttributeOfSelection left in `attributes`.** `attributes` would depend on `sorting` for what it is given and answers.
- **`members` a module with its operations** (invite, appoint, delete). They say who is signed in, which is `access`'s, and signing in reads the accounts: the two would depend on each other.
- **Wait for types that may be declared in any order** ([E4](../upstream/elo.md#e4--types-that-refer-to-types-declared-after-them), [O2](../upstream/opspicy.md#o2--the-types-of-an-area-may-import-those-of-another)). The order is the suite's to choose, and choosing it asks nothing of anybody.

## Consequences

- The input of SetAttributeOfSelection is typed as that of CorrectSortingOfSelection: a selection whose `ids` are not numbers, or that names something else than `ids` and `all`, is refused `400 request.invalid` before the operation sees it, where it was refused `400 emails.selectionInvalid`.
- The emails a board tells, and those a filter being tried would show, are checked one by one against `EmailSummary`.
- A new module is listed after those it depends on. Listed before one whose types it names, the specification is not read, by opspicy nor by the server.
- The routes are as they were: `src/tooling/http/attributes.ts` still serves the two operations that moved.

## What would reverse it

- Operations on several emails that give them nothing (deleting them, moving them to another mailbox): the selection would then be a subject of its own, and a module.
- Two modules whose types name each other: an order would not do, and E4 or O2 would be asked again.
