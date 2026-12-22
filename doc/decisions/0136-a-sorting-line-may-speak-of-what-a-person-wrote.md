# 0136 — A sorting line may speak of what a person wrote

> **Adds to [0134](0134-a-sorting-line-may-speak-of-what-a-machine-sent.md)** a fifth condition of a sorting line, and to [0137](0137-an-organisation-is-furnished-from-what-bothers-its-founder.md) a line of a furnishing.

## Context

An organisation furnished with the type of an email has four values: from a person, newsletter, receipt, notification. Lines give the last three to what nobody wrote by hand ([0137](0137-an-organisation-is-furnished-from-what-bothers-its-founder.md)); nothing gave the first. The product owner made a board split by the type, and its sub-board *From a person* stayed empty: no line can say *all but*.

## Decision

- **A line may speak only of what a person wrote**: an email that is no newsletter ([0090](0090-a-sorting-line-may-speak-of-newsletters.md)) and that no machine sent ([0134](0134-a-sorting-line-may-speak-of-what-a-machine-sent.md)). A fifth condition, which a line on a conversation that starts may name alone; a line is one per who, words, newsletters, machine, person and mailbox.
- **It is neither of the two it denies**: a line of persons that also speaks of newsletters, or of what a machine sent, would meet nothing, and is refused (`rules.personOrNot`).
- **The most precise line speaks**, as before: who, then the words, then newsletters, then machines, then persons, then the mailbox. One line speaks of a conversation, so a line of a sender or of words speaks before the line of persons, and what it does not give is not given.
- **A furnishing with the type writes it**, whatever the rules asked: what a person wrote is given *From a person* and no step, so it stays to sort. As each line of a furnishing, it is an administrator's to change or take away.
- **The dialog of a line offers the condition** *Written by a person*, and the page of the rules shows it as it shows the two others.

## Alternatives

- **Generalise the sorting line**, which is what this is, as 0134 did.
- **A line that speaks of nothing**, the least precise, which would speak where no other does. No column; but it says *every conversation* where it means *what a person wrote*, gives its value to a newsletter in an organisation that put the newsletter line away, and 0089 asks that a line on a conversation that starts speak of something.
- **A condition that denies another**: *not a newsletter*, *not sent by a machine*, each a state of its condition (yes, no, any). More can be said, and a boolean a server of the version before reads would have to become three states, twice. Asked for one thing, *a person*, which a member names in a word.
- **A sub-board for conversations with no value** ([0117](0117-a-board-may-split-into-sub-boards.md) names it as its next step). It misses nothing, since no rule is asked, and it shows who has no one on a board split by who. It was proposed, and the product owner chose the line: a conversation then says what it is on its card, wherever it is shown. It may still come, and would show what the line of persons did not reach.
- **A default value of an attribute.** A new notion, for what a line says.

## Consequences

- Migration `0053-a-sorting-line-may-speak-of-what-a-person-wrote` adds `person` to `sorting_lines`, false for every line kept, counts it among what a line may name alone, and adds it to the key of a line. As for 0052, a server of the version before writes no line while the key changes under it; until it is upgraded it reads a line of persons as one of any email.
- A conversation a line of a sender or of words speaks of gets no type from the line of persons: that line says it, or the type stays empty.
- An organisation furnished before has no such line: an administrator writes it, or asks for a board to be proposed again, which adds it.
- `WriteSortingLine.yml` and `ApplyFurnishing.yml` say it; the page of the rules, the dialog and `lineName` show it.

## What would reverse it

Boards split by the type whose *From a person* still misses what members expect there, because their own lines speak first: then the sub-board of no value, or a rule in which every line that meets a conversation gives what the others did not.
