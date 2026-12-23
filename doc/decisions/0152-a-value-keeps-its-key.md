# 0152 — A value keeps its key

> **Adds to [0044](0044-an-attribute-says-something-of-a-thread.md)**, which keeps the values of a conversation by the key of each.

## Context

A conversation holds the key of its value for an attribute (`threads.attributes_json`: `{"1002": {"value": "3"}}`), and so do a board that filters on it and a sorting line that gives it. EditAttribute numbered the values again from 1, in the order given, each time an attribute was saved, and its form sent the labels and the colours alone. Renaming a value, recolouring one, adding one at the end or removing the last kept every key; removing one anywhere else gave the next value its key. The conversations of a value removed showed the next one, those of each value after it the one after, and those of the last a key nobody had; a board and a rule went on naming the keys they named, which now meant other values. Nothing said so. It was found while a demo was set up through the API.

## Decision

**A value keeps its key whatever else changes of its attribute, and a key is never given to another value.**

- **A value given keeps the key it names**, which the form now sends back for every value already there; **or that of the value of its label**; **or, naming no key, that of the value at its place**, which it renames, unless another value given took it. Any other takes a number never given (`valuesKeyed`, `src/domain/attributes/computations/attributes.ts`).
- **A value removed is kept as gone** in `attributes.values_json`, with its key, its label and its colour, and `"gone": true`. Nobody is told it; its key is never given again. A conversation that had it is left with it, unseen, as it is left with the value of an attribute deleted. Given again by the same label, it takes its key back, and those conversations have it again.
- **[`scripts/values-left-behind.sql`](../../software/saras/scripts/values-left-behind.sql) counts the conversations whose value is none of their attribute's**, by organisation, attribute and value, in numbers alone: `removed` (a value removed since this decision) or `unknown` (left so by an edit before it). On the QA stack: `docker compose exec -T postgres psql -U saras saras < software/saras/scripts/values-left-behind.sql`, with its `COMPOSE_PROJECT_NAME` and `COMPOSE_FILE`.

## Alternatives

- **Generalise the attributes: a value removed is forgotten everywhere it is held**, taken off the conversations, the filters of boards and the lines that give it, and the numbering may start again. Each of those modules would sweep an edit of the attributes; a conversation would lose without a trace a value a member gave, where an attribute deleted leaves its values unseen. Keeping the key costs a few bytes in one column.
- **A column of the attributes for the last number given.** It says what the values removed say already, and it is a migration, which this fix needs nowhere else.
- **Find the highest key held by a conversation, a board or a line when a value is added.** Three modules read by the attributes, at each edit, to learn what one list of values can keep.
- **Refuse a removal anywhere but at the end.** It is what an administrator asks for, from the form.

## Consequences

- No migration. A value already removed before this decision is not gone: its key may be given to a value made later, as it was.
- What was moved before cannot be told from the data: a conversation moved onto the next value holds a key its attribute has. An `unknown` value counted says that its attribute was so edited, and which values were after the one removed.
- EditAttribute's specification says that a value still given keeps its key, with an example that removes one and adds another. CreateAttribute numbers from 1, as before.
- An API client that names no key and renames a value while removing another one before it renames by place: it is the one case left as it was, and the form names its keys.
- A server of the version before reads the values gone as values, and shows them; once it saves the attribute, it numbers the values again. Both last only as long as it runs beside this one.
- [US-93](../1-user-stories.md#us-93--give-conversations-our-own-attributes) says it.

## What would reverse it

Administrators who remove a value to clear it from the conversations that have it, and who expect them to have none rather than keep it unseen; or values gone that grow beyond what one column of an attribute should hold.
