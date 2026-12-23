# 0137 — An organisation is furnished from what bothers its founder

> Amended by [0144](0144-a-furnishing-gives-the-work-and-what-is-set-aside.md): with the type of an email, a furnishing gives two boards, the work and what is set aside.

## Context

Getting started asked a newcomer to connect a mailbox, give a key, read a prompt and choose a way of working, and left them on a board made for nobody in particular: the two camps, a priority, no rule. What makes saras theirs (the words of the workflow of [0066](0066-an-organisation-chooses-the-words-of-its-workflow.md), the attributes of [0014](0014-the-priority-is-an-attribute-of-the-organisation.md), a board that splits, rules, prompts) was all there, each on its own page under Configuration, to be found later by who already understood the tool.

The product owner asked for the reverse: ask first what bothers them about email, propose a board that answers it, let them change it, and apply it before the first email is fetched, so that the first screen of conversations is already sorted their way.

Each part of what is proposed has its operation already: ChooseWorkflow, CreateAttribute, and the operations on boards, rules and prompts.

## Decision

**What an organisation starts with is a furnishing, proposed from what its founder says bothers them and applied by one operation, ApplyFurnishing.**

- **A furnishing** ([`shared/furnishing.ts`](../../software/saras/shared/furnishing.ts)) names the workflow, the attributes among five saras offers (type, who, priority, relationship, category), what the board splits by, the rules and the replies prepared. It names them by keys: what each is called is the server's to say, in the language of who applies it.
- **The proposal is a computation, `furnishingFor`**, of the browser and the server alike. The problems ticked count in the order they are shown: the first gives the workflow, the attributes and the rules of all add up.
- **ApplyFurnishing** takes the furnishing the founder ended with, not their answers: what they changed on the proposal is what is applied. It is an administrator's, and may be called again: an attribute the organisation has under that name is left as it is.
- **A new organisation starts with no attribute of its own.** The priority of [0014](0014-the-priority-is-an-attribute-of-the-organisation.md), which every organisation was given when it was made, is one of the five: an organisation has it when its founder asked for it. The product owner decided so.
- **A rule of a furnishing is a sorting line**, one any administrator could write on the page of the rules, kept for every mailbox: somebody writing again in a conversation that waits or ended brings it back to our turn; so do seven days of rest where we wait; what nobody wrote by hand is put where a conversation ends when it arrives, and given its value of the type: *Newsletter*; *Receipt*, for what a machine sent with a subject that says so, by one line of words, in English and in French ([0135](0135-the-words-of-a-subject-may-be-one-of-several.md)); *Notification*, for anything else a machine sent ([0134](0134-a-sorting-line-may-speak-of-what-a-machine-sent.md)). With the type, whatever the rules asked, what a person wrote is given *From a person* and stays to sort ([0136](0136-a-sorting-line-may-speak-of-what-a-person-wrote.md)). Nothing marks such a line as furnished: it is changed and taken away like any other.
- **Getting started is the question, the proposal, a mailbox and its folder, and ends on the board.** The steps that asked for the key of the AI, showed the first prompt and asked when the AI writes are gone from the path: the product owner asked for no key to be asked, an installation giving its own, and the two others delay the board for what Settings and Prompts hold already. An invited member still ends on a first email.
- **What a furnishing splits by is a board of its own**, shared, with every conversation on it, split into a kanban per value of the attribute ([0117](0117-a-board-may-split-into-sub-boards.md)) and named after it: *By who*. The board of every step does not split, and stays as it is. A mailbox is no attribute, so no board splits by mailbox yet. The proposal does not ask what to split by: the product owner found it one setting too many. It follows from the attributes ticked (`splitFor`): who takes an email, where emails have one; else the category; else no such board. The operation still takes it, so that asking it again is a change to the page alone.
- **A reply per category is a prompt, written once** ([`first-prompts.ts`](../../software/saras/src/domain/prompts/first-prompts.ts)): for a question, a problem, a request, billing, each named and written in the language of who applies it, and suiting the emails of its category as any prompt says what it suits ([0009](0009-the-prompt-that-suits-follows-from-attributes.md)). They are asked with the category, and one whose name a prompt of the organisation bears is not added again. The general reply is the first prompt every organisation starts with: asking for it adds nothing.
- **An acknowledgement is one more**, which says an email was received and will be answered, and suits no category. It is proposed with the support desk, where who writes is told at once that they were heard, and offered with any workflow.
- **It applies all of that but one rule today.** The rule that needs what a line cannot say yet, who takes an email of a category, joins it when a line can. Until then the operation is not given it.

## Alternatives

- **The browser calls the operations there are, one after the other** (ChooseWorkflow, CreateAttribute five times, and so on). No new operation. But a connection lost midway leaves half a furnishing, which the page cannot tell from one chosen; the names of the attributes and the words of the rules would be the browser's to send, in whatever language it runs in, and any text at all; and a rule names the attribute it reads by its key, which only the transaction that made it knows without asking again. The product owner chose one operation.
- **Generalise `furnishOrganization`**, what CreateOrganization and StartOrganization do to an organisation they make: it is the closest thing there is, and gives the first prompt and a priority. It runs before anybody was asked anything, in the transaction that makes the organisation, and sign-up should not grow a questionnaire. The table of what a priority is (`first-attributes.ts`) is now ApplyFurnishing's, and creation gives the prompt alone: see below.
- **Templates of organisations**, kept in the database and copied. A table and its operations for what is today five attributes and four workflows in the code, with nobody to edit them.
- **Apply the answers, not the furnishing.** The server would decide alone, and the page that lets the founder change the proposal would have nothing to send.

## Consequences

- One operation more in `settings`, beside ChooseWorkflow: its specification is `settings/operations/ApplyFurnishing.yml`. No table, no migration: it writes what ChooseWorkflow, CreateAttribute, WriteSortingLine and CreateBoard write. Unlike WriteSortingLine it does not apply the rule to the threads there are: it is meant for an organisation that has none yet.
- The rule on somebody writing again does not tell us from them: a reply of ours sent from another mail client brings the conversation back too. A line cannot say who wrote; when it can, this rule says it.
- Nothing sweeps a furnishing, because none is kept: once applied, its attributes are attributes like any other, deleted and renamed as they are, and go with their organisation.
- The demo and the Background of the operations suite apply a furnishing of the priority alone right after sign-up, so that their seeds are what they were: the same attributes, under the same numbers. The seeds were not rebuilt.
- CreateOrganization and StartOrganization say an organisation starts with one prompt and no attribute of its own; US-93 and 0014 say so too. An organisation made before has its priority still.
- An attribute is recognised by its name. An administrator who renamed Priority and applies a furnishing with a priority gets a second one. Applying is meant for an organisation that just started.

## What would reverse this

Furnishings that organisations want to keep, share or apply again later, to a board rather than to the whole organisation: then a furnishing is a thing of the state, with a name, and the alternative of templates is the right one.
