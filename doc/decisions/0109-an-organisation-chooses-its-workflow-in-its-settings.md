# 0109 — An organisation chooses its workflow in its settings

> Where it is chosen is superseded by [0129](0129-the-workflow-is-chosen-on-stands-in.md): on the attribute *Stands in*, no longer in Settings → Organisation.

> **Supersedes, of [0066](0066-an-organisation-chooses-the-words-of-its-workflow.md),** where the workflow is chosen: a cog beside *All conversations*. The rest of it stands.

## Context

0066 put the choice of the words of the workflow where they are seen: a cog beside *All conversations*, for an administrator, and named the other place, Settings, as an alternative. A workflow is chosen once, when an organisation is set up, and seldom again; the cog stood in the menu every administrator sees all day, at the top of the navigation, for a choice they do not make there. The product owner asked to move it to the settings of the organisation.

## Decision

**An administrator chooses the workflow in Settings → Organisation**, in a card of its own between its name and its deletion.

- **The same choice**: each workflow under its name, with the steps of its path in its own words, the one in force chosen. Choosing another applies it at once, says it was saved, and shows the page in the new words.
- **The entry *All conversations* is an entry like the others**: no cog, no ground of its own. It keeps its shorter name in French (*Conversations*), which still fits the menu better than the title of the kanban.

## Alternatives

- **Keep the cog** (0066). The words are seen in the menu, and that is where one may look for what changes them; but the menu then carries, for every administrator every day, a control used once.
- **Both places.** One act in two places, as *I have seen everything* was ([0108](0108-i-have-seen-everything-is-said-in-one-place.md)).
- **In getting started only**, as 0066 said would follow members confused by words changing under them. Nobody has been; and an organisation set up before would have no way to change.

## Consequences

- No operation, no specification, no migration: the browser alone. ChooseWorkflow is the same.
- US-24 and US-63 say so; [the design](../4-design.md) no longer has a cog beside the process.

## What would reverse this

Administrators who do not find where to change the words of the steps, and look for it in the menu.
