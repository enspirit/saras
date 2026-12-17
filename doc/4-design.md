# saras — design

How the interface of saras is designed and built: what it aims for, the rules it follows, its tokens and components, and how each screen is put together. The features themselves are in the [user stories](1-user-stories.md) (`US-xx` below).

There are no screenshots here on purpose. **`/styleguide.html`** on any running instance renders every token and every component with the brand in place, from the same code as the application, so it cannot go out of date.

## 1. What the design is for

saras is a self-hosted web tool to answer email with the help of AI, without handing the AI the keys.

- **Who uses it:** small professional teams handling client email. Members answer, all day, mostly on a laptop and sometimes on a phone; one or two administrators set the tool up. Not technical users.
- **What it sells:** privacy. The design has to make that feel true: calm, precise, and open about what the AI did and what it was shown.
- **Tone:** a quiet professional tool, closer to a good mail client than to an "AI product". No sparkle icons, no gradients, no chat bubbles. The AI is an assistant in the margin.
- **Where it runs:** on the customer's own server, usually under the customer's own brand.

Principles that follow:

1. **The next action is on screen.** Reading an email and sending its reply never requires scrolling to find Send.
2. **A decision sits with what it is about.** Decisions about an email are with the email; decisions about the reply are with the reply.
3. **The AI is named and reversible.** Text it wrote is marked as such, with what produced it and a way back.
4. **Privacy has one sign.** A lock marks every statement about what is, or is not, sent to the AI.
5. **Complete sentences.** The wording is plain and precise; it may be short, never vague.
6. **A brand is more than a tint.** Surfaces, borders, muted text and shadows all derive from the brand's own inputs.
7. **The AI has one colour.** Everything about the AI (what it wrote, the actions that call it, what it is sent) is in the AI colour, `--color-ai-ink` and its tints, and nothing else is. Today the Rose of the Klaro palette, a magenta apart from every brand accent and from the status colours; the value may change, the rule stays.

## 2. Rules the design lives within

| Rule | Consequence |
| --- | --- |
| **No framework, no bundler.** Plain CSS files and TypeScript functions that build DOM nodes. | A component is a function plus a few CSS rules. |
| **Strict layering**: tokens → base → atoms → molecules → organisms → pages. | Pages hold behaviour only: they write no class name and create no element. Anything visual is a component. |
| **Literals only in `tokens.css` and in a brand's `theme.css`.** | Every colour and font is a token, and the inputs of a brand are written once, in its `theme.css`. Components read semantic tokens (`--color-*`), never brand inputs (`--brand-*`). |
| **Brandable.** A brand sets about a dozen inputs; the rest is derived with `color-mix()` and `light-dark()`. | Every screen must hold when accent, canvas, ink, fonts and radius change. Status colours keep their meaning across brands. |
| **Light and dark** from the same tokens, following the visitor's system, or what they chose on their device in Settings › You. | Nothing is designed for one scheme only. |
| **Content-Security-Policy `default-src 'self'`.** | Fonts and icons are self-hosted; there is no inline `style` attribute and no asset from another site. |
| **All wording in translation files** (English, French), ICU format. | No text in code. French runs 20–30 % longer: nothing is sized for English. |
| **Accessibility:** WCAG 2.1 AA contrast in both schemes, visible focus, everything reachable by keyboard. | Labels wrap their controls; icon-only buttons carry a name; dialogs are native `<dialog>` elements. |

`test/unit/design-system.test.ts` and `test/unit/i18n.test.ts` enforce the layering, the token rules and the wording rules.

## 3. Structure

```
public/design/                      web/ui/
  index.css      @layer order         dom.ts        h(): the one element-creation function
  tokens.css     every literal        atoms/        one file per component
  base.css       element defaults     molecules/
  atoms/         one sheet per        organisms/
  molecules/     component            brand.ts      loads name, tagline, logo, sign-in extras
  organisms/                          sanitize.ts
public/brand/                       web/
  theme.css      the brand inputs       app.ts        starts the application, shows the page of each address
                                        pages/        one file per thing a person does
  brand.json     name, tagline, logos   styleguide.ts the living style guide
brands/
  example/       a fictitious firm: green accent, serif headings, 2 px radius
  klaro/         the Klaro Cards brand: purple, Poppins (self-hosted), sign-in extras
```

CSS cascade layers (`@layer tokens, base, atoms, molecules, organisms`) make the hierarchy effective: a later layer wins whatever the selectors. `theme.css` is loaded outside any layer and wins without `!important`. The default brand's is also loaded with the tokens, in their layer: it is where the brand inputs are declared, so a brand that leaves one out keeps the default's ([decision 0015](decisions/0015-the-default-brand-declares-the-brand-inputs.md)).

## 4. Tokens (`public/design/tokens.css`)

Three tiers: **brand inputs**, declared by the default brand in `public/brand/theme.css` → **semantic tokens**, derived from them in `tokens.css` → **component tokens** declared on the component itself (`--btn-bg`, `--card-padding`, `--badge-text`…).

| Group | Tokens | Notes |
| --- | --- | --- |
| Brand inputs | `--brand-accent`, `--brand-on-accent`, `--brand-canvas`, `--brand-ink` (and `-dark` of each), `--brand-font-body`, `--brand-font-heading`, `--brand-radius`, `--brand-color-scheme`, `--logo-height` | Their values are a brand's, and the default brand's are written in `public/brand/theme.css` only: a blue accent, a warm off-white canvas, the system font stack, a radius of 8 px. |
| Surfaces and text | `--color-bg`, `--color-surface`, `--color-surface-sunken`, `--color-text`, `--color-text-soft`, `--color-text-muted`, `--color-border`, `--color-border-strong`, `--color-line`, `--color-hover`, `--color-scrim` | All mixes of ink into canvas. `line` is a hairline inside a surface; `sunken` is the navigation; `scrim` veils the page behind a dialog. |
| Accent | `--color-accent`, `--color-on-accent`, `--color-accent-soft`, `--color-focus` | Soft is 12 % accent on surface. |
| AI | `--color-ai-ink`, `--color-on-ai`, `--color-ai`, `--color-ai-border` | The one AI hue, fixed for every brand (principle 7). `ai-ink` for text, icons and filled AI actions; `on-ai` on it; `ai` is the surface under AI content and AI help; `ai-border` its edge. Steps of the Klaro Rose ramp. |
| Sign-in ground | `--color-brand-panel`, `--color-on-brand-panel`, `--color-on-brand-panel-soft`, `--color-brand-panel-line`, `--color-brand-panel-ok` | The accent taken down to a deep tone; the same in both schemes. |
| Status | `--color-ok`, `--color-warn`, `--color-danger`, `--color-on-danger`, a `-soft` of each, `--color-warn-border` | Steps of the Klaro Success, Warning and Danger ramps, the same for every brand: a dark step for text, a light one for the ground. |
| Information | `--color-info`, `--color-info-soft` | The brand's accent and its soft tint. |
| Values | `--color-value-*` for grey, red, orange, yellow, green, blue, purple, sky, teal, brown; a `-soft` and a `-swatch` of each | The colours of an attribute's values, from the Klaro label palette, the same for every brand. The token itself is the text, readable on its `-soft` ground; `-swatch` is the colour as Klaro shows it, for the dot and the picker. `--color-on-value-*-swatch` is the check on a swatch too light for white. |
| Type | `--font-body`, `--font-heading`, `--font-mono`, `--font-icon`; `--text-xs` 12, `-sm` 13, `-md` 14, `-lg` 18, `-xl` 22, `-2xl` 28; `--leading`, `--leading-tight`; weights 400 / 500 / 600 / 700 | Body text is 14 px. |
| Space | `--space-1` … `--space-8` = 4, 8, 12, 16, 20, 24, 32, 40 | 4 px grid. |
| Controls | `--control-sm` 28, `-md` 36, `-lg` 44, and `-xs` 20 for what a chip holds; `--control-pad-sm` 12, `-md` 16, `-lg` 20; `--control-radius`, `--control-radius-inner`, `--control-inset`; `--icon-sm` 14, `-md` 16, `-lg` 20 | Whatever is pressed or typed in is a control: one height in three steps, each with its padding, and one radius ([5.0](#50-controls), [decision 0069](decisions/0069-a-control-has-one-height-one-radius-one-padding.md)). |
| Shape | `--radius-sm`, `--radius-md` (the brand's), `--radius-lg`, `--radius-pill`, `--border-width`, `--focus-width` | |
| Elevation | `--shadow-1` (card, table, panel), `--shadow-2` (what floats over a page: a menu, a bar of what is ticked), `--shadow-3` (dialog), `--shadow-overlay` (toast) | Tinted with the brand's ink. |
| Motion | `--duration-fast` 120 ms, `--duration-base` 200 ms, `--duration-spin`, `--ease` | Motion confirms an action; it never performs. |
| Layout | `--nav-width`, `--list-width`, `--page-width` 1600, `--form-width` 720, `--auth-width`, `--dialog-width`, `--dialog-form-width`, `--z-sticky`, `--z-overlay` | |

## 5. Components

### 5.0 Controls

Whatever is pressed or typed in is a control, and controls are alike ([decision 0069](decisions/0069-a-control-has-one-height-one-radius-one-padding.md)):

- **One height, in three steps.** Small, 28 px, in a tool bar, a row or a menu; medium, 36 px, on the line of a title and in a form; large, 44 px, for the one action of a screen. Controls on one line have one height.
- **One radius**, `--control-radius`; what a control holds (a segment, the row of a menu) has `--control-radius-inner`, set in by `--control-inset`. A pill is a label (`Badge`, `ThreadState`, `ValueChip`, `Chip`), never a control.
- **One padding per height**, `--control-pad-*`, and the letters that go with it: 13 px when small, 14 px otherwise.
- **A new widget is made of the ones there are**: `Button` (with its `trailing` value, its `ghost` and `flush` forms), `ClearButton`, `Segmented`, `Joined`, `Menu`. A sheet that draws a button, a cross or a menu of its own is the wrong sheet; `test/unit/design-system.test.ts` holds the cross and the radius.

The style guide shows them side by side at each height, and what is built from them: the filters of a kanban, the attributes of a thread, a menu.

### Atoms (`atoms/*.ts`, `atoms/*.css`)

| Component | What it is |
| --- | --- |
| `Icon`, `Spinner` | One glyph of the icon font; something in progress. |
| `Button`, `ButtonLink`, `ClearButton`, `setBusy` | Variants: default, primary, danger (a destructive action at rest), destructive (the same about to happen), ghost, link, tool. Sizes small, medium, large. Optional icon, icon-only, block, flush. Busy: a spinner replaces the icon, the label and width stay. `trailing` is what follows its label: the value it has, its label then being the name of it, quieter, or the chevron of what it opens. `ClearButton` is the one cross there is: what takes something away or clears it, tiny in a chip and in the chip's colour, flush in a `Joined`. |
| `Input`, `Select`, `Textarea`, `Checkbox`, `Toggle` | One field style; invalid state through `aria-invalid`; the ring of focus is drawn over the field's edge, inward, so it never reaches the label. The checkbox is drawn; a toggle is a checkbox drawn as a switch (`role="switch"`), for a setting that is on or off, and joins its label through `CheckField` as a checkbox does; the select keeps its native arrow. Password managers and the browser's autofill are kept off every field but a password and what signs in beside it (`autocomplete` `username`, `current-password`, `new-password`, `one-time-code`): `NOT_A_CREDENTIAL`. |
| `Badge` | accent, ok, warn, danger, neutral. |
| `ThreadState` | Where a conversation stands between them and us, in words, in a pill: solid, filled with ink, when they wrote last; hollow, an outline, when we did; hollow and dashed while a member's draft is kept, dashed in the AI's colour when the draft is the AI's ([decision 0059](decisions/0059-theirs-is-solid-ours-is-hollow.md)). Never the accent, never a colour of its own, never an icon. |
| `WayMark` | Whose an email is, by its glyph in a disc: solid, a disc of ink, when they wrote it; hollow, a ring, when we did. In a row of a thread; not on a `ThreadCard`, whose state says whose its last email is. Never a colour. |
| `Notice` | A tinted paragraph: info, ok, warn, danger. |
| `Avatar` | A person as initials, or a mailbox as an icon. |
| `Chip` | One value among several, removable; optional icon. |
| `TodoMark` | A passage left to complete. |
| `Label` | The words of a control or of a chip, beside a glyph or alone. Its box is its capitals, from their top to the line they stand on, so what centres the box centres the letters, whatever the font: a line of text is otherwise as tall as its font says, and its letters stand above or under its middle while the glyph beside them does not. `Button`, a row of a `Menu`, `Chip` and `WorkflowPath` say their words with it; a component that sets words beside a glyph does too, and moves nothing in its own sheet. Where a browser does not trim the box of a text, the words stand as they did. |
| `Text`, `Muted`, `Small`, `Strong`, `Code`, `Link`, `Heading`, `List`, `Prose`, `RichText`, `SrOnly` | Text. `Prose` is a plain-text mail body; `RichText` is sanitised HTML. |
| `BrandMark`, `Spacer`, `Slot` | The brand's name or logo; a push to the end of a row; a place whose content is replaced without remaking what surrounds it (searching and ticking change the list, never the email open). |

### Molecules (`molecules/*.ts`, `molecules/*.css`)

| Component | What it is |
| --- | --- |
| `Field`, `CheckField`, `FormRow`, `FormSection`, `FormLine`, `FormLines`, `Form`, `Actions`, `Block` | Label, control, hint or error; rows of fields; a part of a form under its title; a line whose name is beside its control, in columns every line shares; rows of buttons. |
| `Card`, `CardSection` | A surface for one subject; a titled part of it. `form` keeps it to a readable width. |
| `WorkflowPath` | Where a thread stands in the workflow, and the way to every other step: a path of the steps on one line where there is room, the current step as a button where there is not; both open the whole workflow as a menu ([decision 0058](decisions/0058-the-header-of-a-thread-draws-the-workflow-as-a-path.md)). |
| `PageHeader`, `PageSection`, `Tabs`, `Steps` | Title, introduction, breadcrumb and actions of a page; a part of a page under its own title, with where it acts and its own action; its parts, each with an address; a short path and where one is on it. |
| `Table`, `Person`, `Facts` | The same facts about several things, its columns at set widths where tables one under the other must line up; who (or which mailbox) with one fact; label and value line by line. |
| `Choices` | One among a few, each explained, as cards or as rows. |
| `Callout`, `Features`, `EmptyState`, `Loading` | Something to know, with room for a control; points of equal weight with their sign; what an empty region says; a screen on its way. |
| `confirmDialog`, `promptDialog`, `formDialog` | A question before something happens, in a native dialog. Destructive ones focus Cancel. A form in a dialog, wider (`--dialog-form-width`), its fields under one another: confirmed, it stays open while what it does runs, says above its answers what failed, and closes once done ([decision 0081](decisions/0081-a-line-of-the-senders-gives-values-and-is-written-from-any-email.md)). |
| `NavItem` | A navigation entry with icon and count. |
| `ValuePairs` | Values given one at a time, one per attribute: only the pairs given are shown, each a small control of the attribute's name and its value chip, which opens its values, then its cross. *Add a value* opens one menu of two steps: the attributes not given yet, found by their name as it is typed, then the values of the one chosen, with the way back. Side by side, wrapping, or one under another. It gives values; the filters say what is shown, and take several values an attribute ([decision 0081](decisions/0081-a-line-of-the-senders-gives-values-and-is-written-from-any-email.md)). |
| `FilterBar`, `FilterButton` | Quick filters on the line of the title of what they filter: who wrote last as a `Segmented`, since when, then one button with the glyph of a funnel that says how many things are filtered on. Pressed once something is, a `Joined` with its count and the cross that takes every filter away. It opens one `Menu`: a search over every value, then a section per thing filtered on, which unfolds to tick values in their boxes, several at once, what is ticked said beside its name; as wide whatever is ticked, so that nothing moves under the pointer; at its foot, what is done with what is filtered. A value ticked filters at once and the menu stays open as it was. |
| `Sortable` | Entries put in order by dragging one onto another, a line showing where it lands, or with Alt and an arrow; the order is told to whoever keeps it. |
| `ThreadCard`, `TickableThreadCard` | One conversation, the same as a line of a list and, `raised`, as a card of a kanban ([decision 0049](decisions/0049-a-thread-is-one-card-in-a-list-and-on-a-kanban.md)). Its title, the one a member gave it or else its subject, on two lines at most, then where it stands, as a `ThreadState`; its last two emails as lines of dialogue read downwards, who wrote each in bold then its first words without the greeting it opens with: the one before, quieter, on a line, then the last on two, so that the card changes as soon as somebody answers; an email we began the thread with is said to be from whom it went to, *To Michel*; its values; under a line, when it began and when its last email was written (how long ago while it is under a day, *2 h ago*, said again every minute), with no mark of whose it was, which its state says, then the shared mailbox where it is given, and how many emails it holds; while what changed is highlighted, in the place of that count, what changed (a disc of the accent and *2 new of 7* for emails of theirs, a ring and *sent by Marc* for ours), and a card where nothing did is faded. In a list, a thick line stands between two of them. The words searched are marked. Tickable: a box before it, on hover and once any is ticked. A card with `drag` is dragged. |
| `TitleEditor` | A title of the first level a member may rename in place: the heading, then a pencil; the pencil, or a click on the heading, puts a field in its place, with *Save* and *Cancel* on its line; Enter saves, Escape cancels, and what is saved empty gives back what the title stood for, which the field says while it is empty. |
| `ThreadMessages`, `ThreadMessage` | The emails of a thread on one sheet, a thick line between two, and one of them as a row ([decision 0051](decisions/0051-the-emails-of-a-thread-are-the-rows-of-one-sheet.md)): an envelope in a disc of ink when it was received; the arrow of an email sent, in a ring, when the mailbox wrote it ([decision 0059](decisions/0059-theirs-is-solid-ours-is-hollow.md)); who wrote it, then what it starts with; the date at the right; what can be done with it, an icon folded and the icon with its word unfolded, pressed when it is the one chosen; unfolded, a menu of what else (a rule for who wrote it); a chevron. Unfolded, nothing moves: the address takes the place of the first words, a second line says to whom, the date is said whole, and the email follows under the name, its files first. On a narrow sheet the date goes under the row. A reply that waits, or is being written, is a row too, under a pencil (the AI's proposal under its glyph), with the mark of where it stands; the row of the reply being written does not fold, and its page takes the sheet edge to edge. |
| `ThreadLeaving` | The pill and the line of a reply that is leaving, for its row of the thread: the pill counts the seconds left, the line empties, and both stop by themselves. The mark of the row is dashed, as what is not done. |
| `ThreadFold`, `ThreadFoot`, `ThreadFootAside` | Between two rows, the middle of a long thread behind its number, with two lines above and under as rows stacked; at the end of the sheet, what is done next with the thread ([decision 0055](decisions/0055-a-reply-is-a-row-of-its-thread.md)). |
| `SearchField`, `FoldedSearchField`, `SearchScope` | A list searched as one types, its cross and Escape clearing it; folded, behind a button with a loop, as tall as the buttons of its line, which opens it with the keyboard in it, the button and the field each where its page puts them, open while it holds a search and folded again once left empty; under it, where it searched. |
| `SelectionBar` | Above a list some of whose emails are ticked: how many, a box for all or none, the actions, the way out. |
| `ActionsMenu` | The menu of what is done to the thing it sits on, a column of a kanban, a card, a line: three dots, a quiet glyph whose name says of what, which open a short list of actions, each with its glyph. It is flush with the end of its button, which is the last thing of a head, so that it stays within what it speaks of; `align: 'start'` for one that begins a line. It is a `Menu`, and opens as every one does: a popover of the browser's own, in the top layer, above every panel and scrolling area, tied to its button by CSS anchor positioning, which turns it to the other side or above where there is no room, and closed by the browser on Escape or a click elsewhere (`web/ui/popover.ts`). |
| `Menu`, `MenuItem`, `MenuGroup`, `MenuAdd`, `MenuNote`, `GroupedMenu` | What opens under a button: the one menu there is. A row is a choice, under the name of its group when it has one, with its glyph, what says more of it, and a tick when it is the one in force; a choice in force that can be taken back is tinted with its colour and ends with its cross. At its foot, a field to add one more. `GroupedMenu` is a button and its menu of choices in groups, opened by a button or by a glyph alone. |
| `ThreadSince` | In a thread, above the first email written since the moment highlighted: a band of the accent, its glyph and *Since 09:12*; every email under it is unfolded, none of them folded behind the number of a long thread. |
| `SinceControl` | What the boards highlight, one control for all of them, beside the name of the product in the menu, small, and on a small screen beside the title of the board ([decision 0106](decisions/0106-a-member-has-one-last-visit-and-one-since-control.md)): a glyph (Lucide's *history*) that opens a `Menu` of moments, each with its time on the right and the tick of the one in force in front, then whether what did not change is faded or left out; once a moment is chosen, a `Joined` pressed, short wherever it stands: it says its time, or once something changed how many in a `Badge`, has no chevron, and its cross is the last row of its menu ([decision 0087](decisions/0087-a-board-header-says-the-board-above-what-narrows-it-below.md)). At the foot of the menu, after a hairline, what the last visit is, wrapping at the width the moments give, and *I have seen everything*, which makes it now for every board ([decision 0106](decisions/0106-a-member-has-one-last-visit-and-one-since-control.md); [decisions 0082](decisions/0082-a-board-highlights-what-changed-since-a-moment.md), [0083](decisions/0083-a-member-is-told-what-changed-since-they-last-looked.md)). |
| `Segmented`, `SegmentedChoice` | A few choices side by side, the current one pressed: a frame as tall as a control, its segments set in. Small in a tool bar or a row. |
| `Joined` | Controls that are one thing in one frame, its parts flush buttons: a filter and the cross that takes it away. Pressed, it says a choice in force as a pressed segment does: the ink of the text, lifted. |
| `RichEditor` | Squire with an icon toolbar. It can show an `AiNote` and tint its text as a proposal, and highlight passages matching a pattern without changing the text. |
| `RecipientField`, `RecipientLines` | Addresses as removable chips, with a place to type one more; several of them as lines over the whole width, the first always there and the others offered by a word at its end ([decision 0056](decisions/0056-a-reply-has-blind-copies-and-says-to-whom-in-its-head.md)). |
| `AttributeBar` | The attributes of the open conversation as a tool bar: each a small `Button`, its name then its value chip. Its `Menu` lists the values as chips; the row of the one it has is tinted with its colour and ends with a cross in that colour that clears it, the menu staying open. For an administrator, a last row adds a value as one types it, in the next colour unused, and gives it to the email. A hairline goes between two attributes, never at the start of a line when the bar wraps. Where four or more have no value, they fold behind *N more*, after those that have one, and *Fewer* folds them again. At its right end, level with its first line, it may say something of them, quietly: *By a rule*, a ghost link to the rules when a rule put the conversation where it stands or gave it values, which says so in full as its tooltip and to a screen reader. |
| `AttachedFiles` | The files that wait to be sent with what is written: a chip each, with its size and the cross that takes it away, and the button that attaches one more. |
| `AiNote`, `AiHelp`, `PromptPick`, `Caution` | The parts of the reply area that concern the AI (see 6.2). |
| `DraftStatus` | How the draft of a reply stands, beside its actions: being saved, saved and when, not saved and why, or discarded, with what can be done about it (*Retry*, *Undo*). |
| `Panel`, `Message`, `MessageAsWritten`, `MessageText`, `MessageViews` | A record with its facts; a reply's body; an email as it was written, in a frame, as tall as the lines its text says when those are given; an email's text, its quotes set back, the history at its end folded and its signature stepping back; and one sheet that shows them one at a time, chosen in its bar. |
| Toast (`createToast`), `Swatch` | One message at a time, at the top, clear of the reply area, with one word that takes back what it says when there is one; a colour token in the style guide. |

### Organisms (`organisms/*.ts`, `organisms/*.css`)

| Component | What it is |
| --- | --- |
| `AuthPanel` | The brand's ground with what it guarantees, and a form beside it. |
| `AppShell` | Navigation and main area. The process is the first entry, the steps of the workflow its children, set in along a line; beside the process, what sets it up, for who may. Below 860 px the steps become a bar at the bottom, without the process. |
| `Page`, `Columns` | A scrolling column from the left edge every page starts at, up to `--page-width`; main content with a narrow aside (260 to 340px), which stays in view as the page scrolls and scrolls on its own when taller than the window; with nothing shown in it, the main content has the row. |
| `Mailbox` | List on one side, reading pane on the other; they alternate on a small screen. |
| `Reading`, `ReadingHeader` | An open thread: its header, and its content, which scrolls as one and is scrolled back to where it was when shown again. |
| `ReplyArea` | The reply area: a page of the thread's sheet, under the row of the reply being written. Its row of actions stays at the bottom of the pane, and ends with what takes back rather than sends. |

## 6. Screens

### 6.1 Shell (US-23, US-41)

The five boxes come first, one per step of the workflow, each with an icon and its count. Configuration (Mailboxes, Prompts, Users, Settings) is a quieter group under its title. At the bottom: who is signed in (name, organisation) and an icon button to sign out. For a member of several organisations, the organisation's name is a link to Settings › Your organisations (US-0C).

Below 860 px the bar at the bottom of the screen holds the steps where it is somebody's turn, the first first, each name on one line and no figure, with a last entry, **More**, that leads to a page offering *New email*, then every step, the boards, the configuration pages, who is signed in and Sign out. While a reply is written there, the bar gives its room to the keyboard and the header of the thread keeps its title only. The page keeps clear of the notch of a phone and of the line at its bottom (`env(safe-area-inset-*)`). Under a finger (`pointer: coarse`) the heights of the controls are taller, one per line still: 26, 34, 40 and 48 px for 20, 28, 36 and 44. Without a connection, the application says so on a screen of its own ([decision 0101](decisions/0101-saras-is-installed-on-a-device-and-keeps-its-interface-there-only.md)).

Every page beside the menu starts at the same left edge, the one the reading pane starts at; none is centred. Its header (crumbs, title, what it is for, its main action) is a row across the page, closed by a hairline, or by its tabs. Below, a block takes the width of its kind: a table, a panel in two parts or a rule being written fills the page, up to `--page-width`; a form or a text keeps `--form-width`. A form is a white card with its title; a page of forms (Settings, a mailbox) is a stack of them, one per thing one saves, and the one that deletes something says so in red, by its title and its edge. On a wide screen a page that holds only a short form leaves room on its right, on purpose.

### 6.2 Reading and replying (US-25, US-30 to US-40)

The reading pane has two parts: a header, and the thread on its sheet, which scrolls as one; the reply area is a row of that sheet ([decision 0055](decisions/0055-a-reply-is-a-row-of-its-thread.md)). The header gives the title of the thread, with a pencil beside it (`TitleEditor`): the pencil, or a click on the title, puts a field in its place, with *Save* and *Cancel* on its line; saved empty, the subject is shown again ([decision 0105](decisions/0105-a-member-gives-a-thread-a-title.md)). An email is one sheet of paper as wide as the pane, as text and as it was written alike (a text keeps a measure of its own, inside), with a bar on top: a small switch between "As written" and "Text only", and, when an invisible image that only tracks was held back, a word that says so. One written in HTML is shown as written, its page filling the sheet as tall as the room it has, from the top (an email that centres itself on its height does not float in the middle), on white whatever the theme and in the system's own font where it names none (a frame loads no font of a brand). As text, the sheet is as long as the text: what is quoted is set back and muted, the history at the end folds under "Earlier messages", and a signature or "Sent from my iPhone" steps back; the names of its files, in the header, open them. The email unfolded last takes the height the thread leaves free, down to the bottom of the pane, while no reply is being written: its sheet reaches the bottom of the pane, Reply under it; a page as written fills that room and scrolls inside it, and never gets shorter than the lines its text says.

- **Header.** Subject, then the path of the workflow (`WorkflowPath`, [decision 0058](decisions/0058-the-header-of-a-thread-draws-the-workflow-as-a-path.md)): the steps the workflow shows, in their order, on one line that never breaks, the one the thread stands in filled with its colour. What is on its left goes back, what is on its right moves on; every step but the current one looks alike and is one click away, and the sentence of a natural move is the tooltip of its step. A step that leaves the path (*Archived*) is not on it: it is in the menu at the end of the path, which shows the whole workflow from top to bottom, and stands apart, filled, when the thread is in it. The path sits beside the subject, or takes the line under it; where it does not fit there either, the header shows the current step alone, as a button in its colour that opens the same menu. No button says a sentence (`shared/workflow.ts`). In a list, a box or a board, a thread moved to a step the list does not show gives way to the next one of the list, which opens in its place, or to the list alone when it was the last; one moved to a step it shows stays open, and so does one replied to. Nothing else moves it ([decision 0041](decisions/0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)). Under it the sender (avatar, name, address), "To … · Cc …" (and "· Bcc …" on an email the mailbox sent with blind copies), attachments as chips, and a short date with the full date as a tooltip.
- **Recipients.** A line each, of removable chips: *To*, always; *Cc* and *Bcc*, two quiet words at the end of the first line until asked for, a line as soon as they hold an address. When the email went to others too, the head of the reply's row holds a switch, *Reply · Reply all*: it takes those people out of the reply or puts them back in copy, leaves what was typed by hand and the blind copies, and presses neither word when the reply goes to some of them only ([decision 0056](decisions/0056-a-reply-has-blind-copies-and-says-to-whom-in-its-head.md)).
- **Editor.** One writing area, with an icon toolbar. It is as long as what is written: the thread scrolls, not the editor.
- **Proposal.** When the AI wrote the text, a note above it says what was done and with which model, and holds *Put my text back*. The text is tinted until the user edits it; the note then adds that it was edited.
- **To complete.** Passages in square brackets, which prompts use where information is missing, are highlighted in the text and counted next to Send. The highlight goes through the browser's highlight registry: the text that is sent is untouched.
- **Use AI.** A framed box in the AI colour. One row: *Check typos* and *Improve style* (outline: they work on the user's text only), and *Write with* joined to the list of prompts (filled: it sends the email received). The prompt that suits the email by its attributes is the one selected, and carries a *Suits this email* label. A line with the lock says that typos and style do not send the email received. While the AI isn't set up, the box says so in its place, with what it will do once it is, and who can set it up: *Ask your administrator*, or, for an administrator, a link to Settings › AI & privacy.
- **Files.** *Attach*, a quiet button with a paperclip after *Send*, opens the choice of files. Each file attached is a chip under the text (`AttachedFiles`): a paperclip, its name and its size, and the cross that takes it away; the line is not there while no file waits. The button is busy while a file is given to the server ([decision 0073](decisions/0073-a-file-waits-in-saras-until-what-it-goes-with-left.md)).
- **Actions.** They stay at the bottom of the pane for as long as any of the reply is in view. *Send*, which asks nothing: the reply area closes and the reply is a row of the thread, leaving ([decision 0060](decisions/0060-a-reply-sent-waits-seven-seconds-and-can-be-taken-back.md)). For seven seconds that row counts down in a dashed pill, *Sending in 5 s*, over a line of ink that empties, with *Undo* and *Send now* for who sent it; a colleague reads *Sending*, and no button; the card of the thread says *We are sending*. *Undo* opens the reply area again on the reply, a draft as it was, and says that nothing was sent. Once it left, the reply is the last email of the thread. A move of the thread by who sent it does not wait: the step asked for is awaited on the path, dashed and beating, the row says *Sending…* then, ticked, *Sent*, and the thread moves after that ([decision 0067](decisions/0067-a-thread-is-moved-once-what-was-sent-has-left.md)). One that could not leave is a draft again, whose row says *Not sent* and why. No button saves: what is written is kept as a draft by itself, a moment after the last change and when the thread is left or the reply area closed, and the reply area opens on it again. Beside *Send*, a `DraftStatus` says how the draft stands: *Saving…*, *Draft saved* and when (and by whom, in a shared mailbox, when it was someone else), or that it could not be saved, and why, with *Retry*. At the far end of the row, always, *Discard draft* drops the draft and what the AI proposed for the email, and closes the reply area; nothing confirms it, and when something was written the toast says *Draft discarded* with *Undo*, for a few seconds ([decisions 0053](decisions/0053-a-draft-is-kept-as-it-is-written.md) and [0055](decisions/0055-a-reply-is-a-row-of-its-thread.md)).

A thread is read as its emails, the rows of one sheet (`ThreadMessages`), each unfolding in place, the latest open: what was received and what the mailbox sent, marked as such, in the order they were written. In a long thread the first email shows, and the last two; the others stand behind their number (`ThreadFold`), three at least, never one unfolded, answered or with a draft waiting. A click on the number makes every email a row.

The reply area is closed until asked. Where a reply is written, the sheet ends with **Reply** (`ThreadFoot`), and with **Reply all** when the latest email received went to others too; each email received has a **Reply** button on its row. **Reply**, at the end, goes on with the thread: the reply is written there, under the last email even when it is ours, and answers the latest email received; *Reply all* opens it addressed to everyone that email went to. **Reply**, on a row, answers that very email, under it, and the emails written since follow the reply. Either way the reply is a row: a pencil, the member's name and *Your reply to …*; its page is the reply area, with the member in its editor, except where a finger points, where that would raise the keyboard over the email. One reply is written at a time, and stays until it is sent or discarded. Once the thread is left, what was written waits as a row where it would be written, at the end for the latest email, under its email for an earlier one: a pencil, whose draft it is, the mark *Draft*, its first words, when it was kept; so does the proposal the AI prepared for the latest email, under the AI's mark. A click on either resumes it. A reply sent leaves the thread where it stands, shown again as one just opened: the reply area closed, and the reply, now the last email of the thread, unfolded and in view, in place of the email it answered. Shown again, a thread is scrolled back to where it was. A thread to sort that someone else started ends that line with what is done instead of a reply (`ThreadFootAside`, [decision 0076](decisions/0076-what-is-said-of-a-sender-is-offered-beside-reply.md)): a button per step that puts it away, and *Always*, a menu of its sender's address and domain; they go under the reply buttons, whole, where the sheet is narrow.

A thread in **Solved** or **Archived** has no reply area: it is put in our camp first. One in **To sort** has it, as one in either camp ([decision 0068](decisions/0068-a-reply-is-written-from-to-sort-too.md)). A draft kept for one of its emails shows there as a panel under that email: by whom and when, To, Cc, Bcc, and whether the proposal was edited.

**A new email** (US-38, [decision 0072](decisions/0072-a-member-writes-an-email-that-answers-none.md), [decision 0075](decisions/0075-a-new-email-is-written-on-the-board-one-looks-at.md)) is written where a thread is read, and read as one: in the panel over a kanban, in the reading pane beside a list, the board staying as it is. Its title, *New email*, with the path at the top right, which says the step the thread will begin in and takes another; under it the `AttributeBar` of a thread, with the values the board gave, each changed or cleared there; one sheet, whose head has a line *From* where the member has several mailboxes (a menu), the lines of the recipients and a line *Subject*; the editor and the actions of a reply, *Send*, *Attach* and the files attached, the `DraftStatus` and *Discard draft*, and of the help of the AI *Check typos* and *Improve style* (`AiHelp`, with the `AiNote` that undoes it). Sent, the sheet is the row of what is leaving, with *Undo* and *Send now*; once it left, the panel shows the thread it began, on the same board. While it is written or leaving it has a card among the conversations of the boards its thread will show on, a `ThreadCard` as theirs: *To Michel*, its subject, *We are drafting*, *We are sending* or *Not sent* with why in the place of its first words, and *New email* or its files where a thread says how many emails it holds ([decision 0079](decisions/0079-a-member-writes-several-new-emails-each-with-its-card.md)). It is reached by *New email*, the one primary button of the navigation, above the process, with a pen: a button and not an entry, since it leads to no screen and leaves the board where it is (on a small screen it is the first thing of the page of *More*). And from the menu at the top right of each column of a kanban (`ActionsMenu`), three dots that open what is done in that step: *New email* begins it in the step of that column. The card of a conversation we began names whom we wrote to, *To Michel*, with *+2* for two others.

### 6.3 Boxes (US-20 to US-24)

**All conversations** is the first entry of the navigation and where one starts: the kanban of every step, a column each, so that the workflow is seen before it is explained ([decision 0063](decisions/0063-the-process-is-a-kanban-and-the-first-thing-seen.md)). Its steps are its children, set in along a line and always shown: **To sort**, **In our camp**, **In their camp**, **Solved**, **Archived**. For an administrator a cog beside the entry opens the workflows the organisation chooses among, each under its name with its steps in its own words: the same steps, said as two camps, as a support desk or as tasks ([decision 0066](decisions/0066-an-organisation-chooses-the-words-of-its-workflow.md)). A box holds the emails received in the threads that stand in its step. On the line of its title, it is filtered. It is filtered on where a thread stands (the columns of the other steps are then empty); the mailboxes, where there are several; the values of each attribute of the organisation; who wrote last, in the words a card says it with. On a small screen, beside the title comes since when (`SinceControl`), which says how many conversations changed; then, after a hairline, on a large screen whose turn it is, a switch between *All*, *They wrote* and *We wrote* (`Segmented`), and *We are drafting* (*Brouillons*), the threads where a reply waits to be sent, written by a member or by the AI, as its card says it, dimmed where none waits and always in its place, so that the switch does not change under the pointer; then one button, *Filters*, which says how many things are filtered on and opens them all in one menu (`FilterButton`): a section each, unfolded to tick values, several at once, any of which will do; the menu stays open as values are ticked. On a narrower screen there is no switch, and who wrote last is a section of the menu. What is filtered is in the address, and each column counts what it holds of it. The cross of the pressed button takes every filter away, and *Keep as a board*, at the foot of the menu as soon as something is filtered, opens the form of a new board with these conditions in place, as a kanban, waiting for its name. The head ends with what fetches and a menu ⋯ of what is done to the board now and then: its form, for who manages a board kept, and *I have seen everything here* ([decision 0087](decisions/0087-a-board-header-says-the-board-above-what-narrows-it-below.md)). Where the filters do not fit beside the title they go under it, since when staying beside it; on a phone it goes with them, and when mail was fetched is said by the hover of the fetch button alone. Searched, the process is a list, as a kanban is not searched: where a search goes beyond the step it was made in. On a small screen the bar holds the steps and one starts in our camp: a kanban has no room there.

A box is a board: the one the workflow gives for a step. Every screen that lists threads is one page, which does what the definition of its board says, a board the workflow gives and one a member kept alike: the threads it shows, as a list or as a kanban, whether a reply is written from it or its threads are only sorted, whether several are ticked at once, and the attributes its cards show ([decision 0057](decisions/0057-every-list-of-threads-is-a-board-said-by-its-definition.md)). Today the board of a step is a list that is not ticked, a reply is written from **In our camp** and **In their camp**, and every card shows every attribute of the organisation.

The list header is the board, then what narrows it ([decision 0087](decisions/0087-a-board-header-says-the-board-above-what-narrows-it-below.md)). Its first line gives the box's name, cut before anything else gives way, and no count beside it (the menu says it); on a small screen, the `SinceControl`; then, at its end, its search behind a loop, a fetch button, whose hover says when mail was last fetched, and the menu ⋯ of the board. The loop, or `/`, opens the search on a line of its own under the header, which stays while it holds a search. Under it, a line of small controls: whose turn it is as a small `Segmented` in short words (*All · Them · Us*, *Tout · Eux · Nous*, and *Draft*, *Brouillons*, where a reply is being written), which the kanban of the process says in long ones, and kept in the address with the rest of its filter; then, at the end of the line, the small `FilterButton` of its filters (on the list of a step, every one but where a thread stands, which the address says). A conversation is a `ThreadCard`: its title, and where it stands, in words (*They wrote last*, *We wrote last*, *The AI wrote a draft* for as long as a proposal written with a prompt stands unchanged, kept as a draft or not, *We are drafting* from the first change a member makes to what waits); its last two emails, who wrote each and its first words; a chip for each value it has for the organisation's own attributes; then when it began and when its last email was written, *2 h ago* while that is under a day, the short name of its shared mailbox when the member sees several, and how many emails it holds. The list is ordered by the last email somebody else wrote.

Opening a conversation leaves the list where it was scrolled: each list (a box or a board, as searched) is scrolled back to where it was whenever it is shown again. A board lists its conversations with the same cards and reads them in the same pane; one defined as a kanban shows the same cards, raised, in its columns, and its entry in the navigation carries the kanban icon where a list carries the list's. A card opened shows its thread in a panel over the kanban, closed by the cross at its top right, a click beside it or Escape. A reply leaves the panel open, as it leaves a thread open beside a list: the thread is still to be moved.

A thread moved stays open while its list or its kanban still shows it. One moved to a step they do not show gives way, and is seen leaving: its card slides away and the ones under it take its place, the thread read fades, and the next one comes up in its place; over a kanban, the panel slides away first. A reader who asked for less motion sees none (`web/ui/motion.ts`).

An empty box says so with an icon and a sentence, and links to Connected accounts when none is connected. With no email open, the reading pane names how many are in the box and what to do.

### 6.4 Arriving (US-01 to US-04)

Sign-in, sign-up and the invitation page share one layout that fills the window. On the brand's ground: the name or logo, the tagline, and the guarantees with their signs. Beside it: the form, centred, with the language picker in the corner. Sign-up and the invitation ask for a name, shown to other members in place of the address. An invitation to an address that has an account asks for neither name nor new password (US-0B): the password of the account, or one button for who is signed in with it; signed in with another address, a warning says whom it is for, with the way to sign out.

A brand can add three things to this screen through `brand.json`: a byline next to the name, a credit under the form, whose words may link (`creditLinks`, a map of the text of each link to its address), and a statement that the installation and its AI are hosted in Europe.

### 6.5 Connecting a mailbox (US-10 to US-16)

Getting started is a path, shown at the top of each of its screens (US-08). It is built to take whoever creates an organisation from sign-up to a first email in a few minutes: sign-up leads straight to it, each step asks only for what nobody else can know, and the things a newcomer would not find alone (the prompt, how the tool works) are shown rather than left in the navigation. An invited member only goes through the first two steps.

1. **Connect.** Administrators first choose whose mailbox it is: *Mine* or *Shared by the team*. Then where it is hosted: any standard mailbox, chosen to begin with, then Google and Microsoft. A provider the server is not set up for is disabled and says why. A standard mailbox asks for address, password and display name, with server settings in their own section; Google and Microsoft lead to the provider. For a first mailbox the address and the name come from sign-up. The server asks the address's domain who hosts its mail (its MX records): an address at Google or Microsoft is steered to signing in there when the installation offers it, and told why a password will probably not do when it does not; for other known hosts the servers are filled in, and the usual names are proposed otherwise. The connection is tested before anything is saved.
2. **Folder.** The mailbox's own folders as a list, the inbox first and preselected. The button waits for the first fetch, so that the next screen has emails in it.
3. **AI key**, only when no key is available and the person is an administrator: the organisation's OpenRouter key, with a link to where one is created, or *Later*.
4. **Prompt** (administrators): the organisation's one default prompt, to read and adjust, with the other ready-made prompts beside it to add in one click.
5. **Writing** (administrators): when the AI writes a proposal of reply, as one choice of two, each saying what the AI is sent. *When I ask*; *At fetch, to review here*. Neither sends anything. Applying one prepares proposals for what the first fetch brought in, if asked.
6. **A first email.** The first email, open, to sort: a line says to reply to it or to say where it stands, and then, in the reply area, what to try.

Once connected, **Connected accounts** is a table: mailbox, folder watched, last fetched, in our camp. *Fetch now* is labelled; changing the folder and disconnecting are icon buttons. A connection error shows as a callout above the table.

### 6.6 Administration (US-05 to US-07, US-50 to US-53)

- **Prompts** is a table of name, description and use, followed by the choice of when the AI writes, then the ready-made prompts not yet added. A prompt is edited on its own address, with a breadcrumb back.
- **Users** is a table of members (name, role, joined, personal mailboxes) and one of pending invitations. *Invite someone* opens the form; the fresh link appears as a callout with Copy.

A destructive action at rest is a red icon button. It is always confirmed in a dialog whose red button says what will happen.

### 6.7 Settings (US-60 to US-69, US-0C to US-0E)

One tab per audience, each with its own address.

- **You:** name and signature, with one Save; password, display and deleting one's account, each in a card of its own. Display holds the language and light or dark, each as radios on one line that apply at once; light or dark is not offered when the brand forces one.
- **Your organisations:** a table of them, with what one is in each and *Work here* on the others; starting another, where sign-up is open; leaving the one worked in, in red, for a member of several.
- **Organisation** (administrators): its name, and deleting it.
- **AI & privacy:** the model and the key, beside when the AI writes with what it is sent then; then the guarantees as five titled points with their signs, and the one setting that is the user's part.

## 7. Brands

A brand is a folder, named by `BRAND_DIR`: the look is changed without touching the code. A file missing from the folder falls back to the default brand's.

| File | Role |
| --- | --- |
| `theme.css` | The inputs of section 4, a dozen variables: accent colour, background, text (light and dark), fonts, corner radius, light/dark mode. Everything else is derived from them. One left out keeps the default brand's value. |
| `brand.json` | `name` (title, tab, wording), `tagline` (one text, or one per language: `{ "fr": "…", "en": "…" }`; a `{a|b|c}` in it is a word typed in turn, one at a time, and erased before the next), `logo` and `logoDark` (file names in the folder, optional). For the sign-in page, optionally: `byline` and `credit` (one text, or one per language), `creditLinks` (`{ "Enspirit": "https://enspirit.be" }`: the words of the credit that link) and `euHosting` (`true` when the installation and the AI it calls are hosted in Europe: the page then says so). |
| `favicon.svg`, logos, fonts | Served from the folder. |
| `icon-192.png`, `icon-512.png`, `icon-maskable.png` | The icon of saras installed on a device ([decision 0101](decisions/0101-saras-is-installed-on-a-device-and-keeps-its-interface-there-only.md)): the first two as the favicon, the third with its ground to the edges and its glyph in the middle, which a phone cuts to its own shape. With them, `shortName` in `brand.json`: a dozen letters at most, for under the icon. |

`/styleguide.html` shows every token and component with the brand in place: it is the page to watch while tuning `theme.css`. Start from the default brand: `cp -r public/brand my-brand`, then `BRAND_DIR=./my-brand npm start`; with Docker, mount the folder.

| Brand | Folder | What it shows |
| --- | --- | --- |
| Default | `public/brand/` | Neutral: blue accent, warm off-white canvas, system fonts. |
| Example | `brands/example/` | A fictitious firm: green accent, serif headings, 2 px radius, a logo. |
| Klaro Cards | `brands/klaro/` | Purple accent, violet ink, Poppins self-hosted; byline, credit and European-hosting statement on sign-in. |

```bash
BRAND_DIR=./brands/klaro npm start
```

Fonts of a brand live in its folder and are declared with `@font-face` in its `theme.css`. Icons are Lucide (ISC licence), pinned to an exact version in `package.json` and copied next to the compiled interface by `npm run build`; the glyph codes in `atoms.css` belong to that version.

## 8. Adding to the design

- **A component:** the function in `web/ui/<tier>/<component>.ts`, its style in `public/design/<tier>/<component>.css` (listed in `public/design/index.css`), an example in `web/styleguide/<tier>.ts`.
- **An icon:** its name in the `IconName` type and its glyph code in `atoms/icon.css`, taken from the pinned Lucide version.
- **A token:** in `tokens.css`, derived from the brand inputs where it is a colour. **A brand input:** in `public/brand/theme.css`, with the default brand's value, and read in `tokens.css`.
- **Wording:** a key in the section's file under `public/i18n/en/` and `public/i18n/fr/`; the tests check that both have it and that it is used.

## 9. Known limits

- The select keeps the browser's own arrow.
- Toasts show one message at a time, at the top of the screen.
- On a phone, tables scroll sideways inside their frame.
