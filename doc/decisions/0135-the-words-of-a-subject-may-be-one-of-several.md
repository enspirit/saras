# 0135 — The words of a subject may be one of several

> **Adds to [0089](0089-a-sorting-line-may-speak-of-the-subject.md)**: the words a line asks of a subject are one of several, parted by a bar.

## Context

A line asks words of a subject, found as they are written ([0089](0089-a-sorting-line-may-speak-of-the-subject.md)). What a member means is often a family of words: *receipt*, *invoice*, *payment*, *order*, and the same in French. A furnishing wrote a line per word, eight lines that give the same thing ([0137](0137-an-organisation-is-furnished-from-what-bothers-its-founder.md)); the product owner, reading the page of the rules, asks for one.

## Decision

- **A bar parts the words of a line, and one of them is enough**: `receipt | invoice | "order confirmed"` holds of a subject that holds any of the three, each found as 0089 says, where a word starts, whatever its case and accents.
- **Quotes hold what is one**: between `"` a bar is a sign as any other, and the quotes are not of the words. Outside quotes nothing else is read: no star, no expression. Quotes of a subject are not read either, so that words written from a subject that quotes something meet it.
- **Each is kept as 0089 keeps words**: without the `Re:` or `Fwd:` before it, its spaces as one, in lower case; what is nothing is left out, and a line of nothing but bars is refused (`rules.invalidSubject`). They are kept with a bar between two, those that hold a bar between quotes, in the 200 characters a line has (`shared/subject.ts`, `wordsSaid`, `wordsKept`).
- **The precedence does not change**: a line with words speaks before one without, the longer words first, which counts the whole of what is written.
- **A furnishing writes the receipts in one line**, of the eight words.
- **A line written from an email** starts from its subject, between quotes if it holds a bar.

## Alternatives

- **A line per word**, as it was: nothing to learn, and a page of rules nobody reads to its end. Changing what the receipts give meant changing eight lines.
- **A comma, or a new line.** A comma is in too many subjects (*Hello, your order*); a bar is in few, and reads as *or* to who has seen one.
- **A list of words kept as such**, an array in the column. The dialog would need a field per word or chips; the column is read by a server of the version before as text, which a text with bars still is.
- **An expression.** As in 0089: what the kind `elo` will be for.

## Consequences

- No migration: the column `subject` keeps a text. A line kept before with a bar or a quote in its words now reads them as this says: `a | b` meets *a* or *b*, where it met the four signs. A server of the version before reads a line of several words as words to find as they are, bars included, and meets nothing with it until it is upgraded.
- An organisation furnished before keeps its eight lines; one furnished again gets the one beside them, since a line is one per words.
- The field *Subject has* shows the notation as its placeholder.
- The words of a line are shown as the line keeps them, on the page of the rules and in the name of a line: no quotes are put around them, which would read as quotes of the notation.
- `tests/operations/specification/rules/operations/WriteSortingLine.yml` says it of a line; `ApplyFurnishing.yml` counts three lines for what is put aside.

## What would reverse it

Members who write a bar meaning the sign, or who ask for *all of these words*: the notation would then be a list in the dialog, and a column of its own.
