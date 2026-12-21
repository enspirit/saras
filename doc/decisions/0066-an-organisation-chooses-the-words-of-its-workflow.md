# 0066 — An organisation chooses the words of its workflow

> Amended by [0131](0131-the-steps-are-named-by-what-they-are.md): a fourth workflow, *Inbox zero*, and *Two camps* sets aside rather than archives.

> Amended by [0130](0130-no-move-is-put-forward.md): there are no moves left to say in other words.

> Where it is chosen is superseded by [0109](0109-an-organisation-chooses-its-workflow-in-its-settings.md): in Settings → Organisation, no longer a cog beside *All conversations*.

> **Amends [0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md) and [0050](0050-the-steps-of-a-thread-say-whose-turn-it-is.md)**: the workflow was one, said in the same words to every organisation. It is still one; an organisation now chooses the words it is said in.

## Context

The steps of a thread are named by whose turn it is: *To sort*, *In our camp*, *In their camp*, *Solved*, *Archived* ([0050](0050-the-steps-of-a-thread-say-whose-turn-it-is.md)). The two camps say the idea exactly, and they are saras's own words: a team that answers its customers thinks of a conversation as *open* or *pending*, one that works through its mail as *to do* or *waiting for*. Both mean what the camps mean, and neither recognises itself in them at first sight. Shown to such a team, saras has to be translated aloud before it can be explained.

0041 and 0050 both name what would reverse them: organisations that need other steps, which the table of threads already allows. Nobody has asked for other steps yet. What was asked for is to show two or three workflows and switch between them, with only the labels changing for now.

## Decision

- **saras offers several workflows, which are the same steps and the same moves in other words** (`WORKFLOWS`, in [`shared/workflow.ts`](../../software/saras/shared/workflow.ts)):

  | | `sort` | `todo` | `sent` | `none` | `ignored` |
  | --- | --- | --- | --- | --- | --- |
  | **Two camps** (`camps`) | To sort | In our camp | In their camp | Solved | Archived |
  | **Support desk** (`desk`) | New | Open | Pending | Solved | Discarded |
  | **Tasks** (`tasks`) | To clarify | To do | Waiting for | Done | Dropped |

  Under each, a thread starts in the first step, a reply is written from the second and the third, the last leaves the path, and the natural moves link the same steps: *Put in our camp* is *Open*, and *Mark as To do*.
- **The workflow is the organisation's, and an administrator chooses it** ([ChooseWorkflow](../../tests/operations/specification/settings/operations/ChooseWorkflow.yml)). Every member of an organisation reads the same words for the same step; an organisation starts with the two camps.
- **It is chosen where the process is**: a cog beside *All conversations*, for an administrator, opens the workflows, each under its name with the steps of its path in its own words, the one in force ticked. Choosing shows the screen again in the new words, at once. The entry has a name of its own, which a language may make shorter than the title of the kanban, to leave the cog its room: *Conversations* in French, under which the kanban is still *Toutes les conversations*.
- **Choosing moves nothing.** The keys of the steps are kept, as in 0050: a thread stands where it stood, a board filters what it filtered, the colours given to the steps stay theirs, and the API says the same keys.
- **The words of a workflow are a dialect of the interface** (`speak`, in `web/i18n.ts`): under `workflows.<key>` in `public/i18n/`, a workflow says again, by their own keys, the messages that name a step or a move, and whatever sentence mentions one. A message it does not say is said as usual, so the first workflow says nothing, and no page asks which workflow is in force. The server tells the workflow of the organisation with who is signed in, and sends no word of it.

## Alternatives

- **Each member chooses their own words.** Rejected: two colleagues who speak of the same thread would name its step differently, and the attribute "Stands in" would have as many readings as readers. It would be kept in the browser, and need no operation; it is what to do if the choice proves to be a matter of taste and not of the team.
- **The steps as the organisation's own values**, which 0041 and 0050 name. Not taken now: it is what a team asks for once it has a step saras lacks, and what was asked for here is words. The choice made here stays in its way as little as can be: a key per organisation, and nothing kept by name.
- **The choice in Settings, with the other settings of the organisation.** Rejected as the only place: the words are seen in the menu and on the kanban, and that is where one looks for what changes them. It costs a cog that only administrators see.
- **The words of each workflow in the code**, as the labels of its steps. Rejected: no sentence is in the code, and a workflow is said in every language.
- **A page that asks the workflow for each word** (`nameOfStep(workflow, key)`). Rejected: every sentence that mentions a step, the empty states, the hints of getting started, would have to ask too, and a forgotten one would say *in our camp* to a team that has none.

## Consequences

- The server still names the values of "Stands in" in the words of the two camps, for whoever calls the API: the interface names them by their key.
- A member learns that an administrator changed the workflow when they load the interface again.
- The documentation, the specification and the code go on speaking of the two camps: they are the names of the steps, of which the others are translations.
- A workflow added is a key in `shared/workflow.ts` and its words in each language; `test/unit/workflow.test.ts` holds that each names every step and every move, each step differently.
- The demo organisations keep the two camps unless their seed says otherwise (`organizations.workflow`).

## What would reverse it

Teams that ask for a step the five do not have, or for a move the workflow should forbid: then the steps become the organisation's own, as 0041 says, and the workflows offered here are what it starts from. Or members confused because the words changed under them: then only the administrator who sets the organisation up is offered the choice, in getting started, and the cog goes.
