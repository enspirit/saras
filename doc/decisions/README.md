# Decisions

A choice between real alternatives is a record here, numbered, named by what is now true. A record is not edited once what it decides was built: a later one supersedes it, and the earlier one says so at its top.

## What a record holds

| Section | Says |
| --- | --- |
| **Context** | What was open, and what was already there. |
| **Decision** | What is now true, in a sentence, then its parts. |
| **Alternatives** | What else was possible, and why each was not taken. |
| **Consequences** | What changes with it: the stories, the specification, the schema, what a server of the previous version sees. |
| **What would reverse it** | What, once observed, would make the decision wrong. |

## A record that adds to the model

A record that adds a table, a module or a family of operations says two things more. [Decision 0072](0072-a-member-writes-an-email-that-answers-none.md) said neither, and a new email became a second model of a reply: seven operations written twice, and a retention that forgot one of the two, until [decision 0078](0078-what-a-member-writes-is-kept-in-one-table.md) made them one table.

- **Its Alternatives names the closest concept there is**, as *Generalise X*, with what the new thing does that X cannot. A constraint of today's schema is not a reason: a column that becomes optional is a migration, not a second model. A record that says the new thing works "as X does" has named X.
- **Its Consequences lists what sweeps X**, with what was done there for the new thing: retention, the end of a membership, the deletion of an organisation, each mail provider, the demo and the seeds. A line that says "as X does" is held by a test, or is not written.

Two checks hold what this asks, after the fact: [`tests/harness/twins.ts`](../../tests/harness/twins.ts) on the operations of two modules, and `test/integration/twin-tables.test.ts` of [`software/saras`](../../software/saras/) on the columns of two tables. An exception listed in either names its record.
