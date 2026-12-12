// Where a thread stands in the workflow, and the way to any other step (decision 0058). With room, a path: the steps shown
// on it in their order, on one line that never breaks, the current one filled; what is on its left goes back, what is on its
// right moves on. Without room, the current step alone, as a button. Both open the same menu: the whole workflow, top to bottom.
// While a move is under way the step it leads to is awaited: dashed, and beating, until the thread stands in it (decision 0067).
import { Icon } from '../atoms/icon.ts';
import type { IconName } from '../atoms/icon.ts';
import { Label } from '../atoms/label.ts';
import { toneClass } from '../atoms/value-chip.ts';
import type { Tone } from '../atoms/value-chip.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { Menu, MenuGroup, MenuItem, opening } from './menu.ts';

/** A step of the workflow, for a thread that stands in one of them. */
export interface PathEntry {
  key: string;
  name: string;
  icon?: IconName;
  tone?: Tone;
  /** The step the thread stands in, one before it, or one after it. */
  way: 'here' | 'back' | 'forward';
  /** Whether the line draws it: one it does not draw is in the menu alone, or apart when the thread stands in it. */
  onPath: boolean;
  /** What the natural move that leads to it says, when one does: the tooltip of the step, and what marks it in the menu. */
  move?: string;
}

/** A choice a page adds at the foot of the menu: it does more than a move, and leads to a step, which is awaited as a move's is. */
export interface PathChoice {
  label: string;
  icon?: IconName;
  leadsTo: string;
  onPick: () => unknown;
}

export interface WorkflowPathOptions {
  steps: PathEntry[];
  /** What the path is, to who cannot see it. */
  label: string;
  /** What the button at the end of the path opens. */
  menuLabel: string;
  /** The names of the groups of the menu: the steps before the current one, those after it, those the path does not show. */
  groups: { back: string; forward: string; other: string };
  /** Moves the thread to a step; nothing else can be asked until it is done. */
  onMove: (key: string) => unknown;
  /** Choices of the page's own, in groups under their name, after every step. */
  more?: { title: string; choices: PathChoice[] }[];
}

/** What the menu does: a move to a step, or a choice of the page's own. */
interface Picking {
  move: (key: string) => void;
  choose: (choice: PathChoice) => void;
}

/** What ends a row of the menu: the tick of the current step, the arrow of a natural move. */
const Mark = (icon: IconName): HTMLSpanElement => h('span', { class: 'workflow-path__mark' }, Icon(icon, { size: 'small' }));

/** The arrow of a step a natural move leads to: back or forward. */
const arrowOf = (entry: PathEntry): IconName => (entry.way === 'back' ? 'undo' : 'arrow-right');

/** The step the thread stands in: filled with its colour, and no button. */
const Here = (entry: PathEntry, mark?: Child): HTMLSpanElement =>
  h('span', { class: cx('workflow-path__step', 'workflow-path__step--here', toneClass(entry.tone)), 'aria-current': 'step' }, entry.icon && Icon(entry.icon, { size: 'small' }), Label(entry.name), mark);

/** A step on the line: the current one filled; any other by its name, alike, with what a natural move to it says as its tooltip. */
function StepOnLine(entry: PathEntry, move: (key: string) => void): HTMLElement {
  if (entry.way === 'here') return Here(entry);
  return h('button', { class: 'workflow-path__step', type: 'button', title: entry.move, 'aria-label': entry.move, 'data-step': entry.key, onclick: () => move(entry.key) }, Label(entry.name));
}

/** A step in the menu: the current one filled and ticked; one a natural move leads to, in strong letters with its arrow; any other, quieter. */
function StepInMenu(entry: PathEntry, pick: (key: string) => void): HTMLElement {
  if (entry.way === 'here') return Here(entry, Mark('check'));
  const natural = entry.move !== undefined;
  return MenuItem({ label: entry.name, icon: entry.icon, title: entry.move, weight: natural ? 'strong' : 'quiet', mark: natural ? arrowOf(entry) : undefined, onPick: () => pick(entry.key) });
}

/** The whole workflow, top to bottom: the steps of the path around the current one, under which way they lie; then those the path does not show. */
function WorkflowMenu({ steps, groups, more }: WorkflowPathOptions, { move: pick, choose }: Picking): HTMLDivElement {
  const group = (title: string, entries: PathEntry[]): Child => entries.length > 0 && [MenuGroup(title), entries.map((entry) => StepInMenu(entry, pick))];
  const on = steps.filter((entry) => entry.onPath);
  return Menu([
    group(groups.back, on.filter((entry) => entry.way === 'back')),
    on.filter((entry) => entry.way === 'here').map((entry) => StepInMenu(entry, pick)),
    group(groups.forward, on.filter((entry) => entry.way === 'forward')),
    group(groups.other, steps.filter((entry) => !entry.onPath)),
    (more ?? []).map(({ title, choices }) => [MenuGroup(title), choices.map((choice) => MenuItem({ label: choice.label, icon: choice.icon, weight: 'quiet', onPick: () => choose(choice) }))]),
  ]);
}

/** A button that opens the menu of the whole workflow under itself. */
const opens = (button: HTMLButtonElement, options: WorkflowPathOptions, { move, choose }: Picking): HTMLSpanElement =>
  opening(h('span', { class: 'workflow-path__menu' }, button), button, (close) => WorkflowMenu(options, { move: (key) => (close(), move(key)), choose: (choice) => (close(), choose(choice)) }));

/** The line: the steps shown on the path, a chevron between two; apart, the current one when the path does not show it; at its end, the menu. */
function Line(options: WorkflowPathOptions, picking: Picking): HTMLElement {
  const { move } = picking;
  const { steps, label, menuLabel } = options;
  const track = steps.filter((entry) => entry.onPath).flatMap((entry, place) => [place > 0 && Icon('chevron-right', { size: 'small' }), StepOnLine(entry, move)]);
  const apart = steps.filter((entry) => entry.way === 'here' && !entry.onPath).map((entry) => Here(entry));
  const more = h('button', { class: 'workflow-path__step workflow-path__step--more', type: 'button', title: menuLabel, 'aria-label': menuLabel }, Icon('ellipsis', { size: 'small' }), Icon('chevron-down', { size: 'small' }));
  return h('nav', { class: 'workflow-path__line', 'aria-label': label }, h('span', { class: 'workflow-path__track' }, track), apart, opens(more, options, picking));
}

/** The current step alone, as a button in its colour that opens the menu: what is shown where the line does not fit. */
function Folded(options: WorkflowPathOptions, picking: Picking): Child {
  return options.steps.filter((entry) => entry.way === 'here').map((entry) => {
    const button = h('button', { class: cx('workflow-path__current', toneClass(entry.tone)), type: 'button', title: options.label }, entry.icon && Icon(entry.icon, { size: 'small' }), Label(entry.name), Icon('chevron-down', { size: 'small' }));
    return opens(button, options, picking);
  });
}

/** Shows the line where it fits whole in the room its parent gives, and the current step alone where it does not; decided again when that room changes. */
function fitted(root: HTMLElement, line: HTMLElement): void {
  let room = -1;
  const fit = (width: number): void => {
    if (width === room) return;
    room = width;
    // The line is measured as it stands when shown: on one line, as wide as its steps.
    root.classList.remove('workflow-path--folded');
    root.classList.toggle('workflow-path--folded', line.offsetWidth > width);
  };
  const watching = new ResizeObserver(([entry]) => entry && fit(Math.floor(entry.contentRect.width)));
  requestAnimationFrame(() => root.parentElement && watching.observe(root.parentElement));
}

/** Where a thread stands in the workflow, and the way to every other step: a path where there is room for it, the current step and its menu otherwise. */
export function WorkflowPath(options: WorkflowPathOptions): HTMLDivElement {
  const awaited = (key: string): Element[] => [...root.querySelectorAll(`[data-step="${key}"], .workflow-path__current`)];
  /** Has something done that leads to a step, which is awaited until it is. */
  const during = (key: string, act: () => unknown): void => {
    const moving = (now: boolean): void => {
      root.inert = now;
      for (const step of awaited(key)) step.classList.toggle('workflow-path__step--awaited', now);
    };
    moving(true);
    void Promise.resolve().then(act).finally(() => moving(false));
  };
  const picking: Picking = { move: (key) => during(key, () => options.onMove(key)), choose: (choice) => during(choice.leadsTo, choice.onPick) };
  const line = Line(options, picking);
  const root = h('div', { class: 'workflow-path' }, line, Folded(options, picking));
  fitted(root, line);
  return root;
}
