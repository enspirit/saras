// Where a thread stands in the workflow, and the way to any other step (decision 0058). With room, a path: the steps shown
// on it in their order, on one line that never breaks, the current one filled; every other step alike, one click away (decision 0130).
// Without room, the current step alone, as a button. Both open the same menu: the whole workflow, top to bottom, with no heading.
// While a move is under way the step it leads to is awaited: dashed, and beating, until the thread stands in it (decision 0067).
import { Icon } from '../atoms/icon.ts';
import type { IconName } from '../atoms/icon.ts';
import { Label } from '../atoms/label.ts';
import { toneClass } from '../atoms/value-chip.ts';
import type { Tone } from '../atoms/value-chip.ts';
import { cx, h } from '../dom.ts';
import type { Child } from '../dom.ts';
import { Menu, MenuItem, opening } from './menu.ts';

/** A step of the workflow, for a thread that stands in one of them. */
export interface PathEntry {
  key: string;
  name: string;
  icon?: IconName;
  tone?: Tone;
  /** Whether the thread stands in it. */
  here: boolean;
  /** Whether the line draws it: one it does not draw is in the menu alone, or apart when the thread stands in it. */
  onPath: boolean;
}

export interface WorkflowPathOptions {
  steps: PathEntry[];
  /** What the path is, to who cannot see it. */
  label: string;
  /** What the button at the end of the path opens. */
  menuLabel: string;
  /** Moves the thread to a step; nothing else can be asked until it is done. */
  onMove: (key: string) => unknown;
}

/** Moves the thread to a step, from the line or from the menu. */
type Moving = (key: string) => void;

/** What ends the row of the current step in the menu: its tick. */
const Mark = (icon: IconName): HTMLSpanElement => h('span', { class: 'workflow-path__mark' }, Icon(icon, { size: 'small' }));

/** The step the thread stands in: filled with its colour, and no button; in the menu, ticked, and the last of a group when the path ends with it. */
const Here = (entry: PathEntry, mark?: Child, endsGroup = false): HTMLSpanElement =>
  h('span', { class: cx('workflow-path__step', 'workflow-path__step--here', endsGroup && 'menu__item--ends-group', toneClass(entry.tone)), 'aria-current': 'step' }, entry.icon && Icon(entry.icon, { size: 'small' }), Label(entry.name), mark);

/** A step on the line: the current one filled; any other by its name, alike. */
function StepOnLine(entry: PathEntry, move: (key: string) => void): HTMLElement {
  if (entry.here) return Here(entry);
  return h('button', { class: 'workflow-path__step', type: 'button', 'data-step': entry.key, onclick: () => move(entry.key) }, Label(entry.name));
}

/**
 * A step in the menu: the current one filled and ticked; any other alike, so that none looks out of reach. The last step of the path
 * ends a group: a hairline sets the steps that put a thread away apart.
 */
function StepInMenu(entry: PathEntry, pick: (key: string) => void, endsGroup: boolean): HTMLElement {
  if (entry.here) return Here(entry, Mark('check'), endsGroup);
  return MenuItem({ label: entry.name, icon: entry.icon, endsGroup, onPick: () => pick(entry.key) });
}

/** The whole workflow, top to bottom, with no heading. The steps of the path, then, apart, those it does not show. */
function WorkflowMenu({ steps }: WorkflowPathOptions, pick: Moving): HTMLDivElement {
  const on = steps.filter((entry) => entry.onPath);
  const off = steps.filter((entry) => !entry.onPath);
  const last = off.length > 0 ? on.at(-1) : undefined;
  return Menu([...on, ...off].map((entry) => StepInMenu(entry, pick, entry === last)));
}

/** A button that opens the menu of the whole workflow under itself. */
const opens = (button: HTMLButtonElement, options: WorkflowPathOptions, move: Moving): HTMLSpanElement =>
  opening(h('span', { class: 'workflow-path__menu' }, button), button, (close) => WorkflowMenu(options, (key) => (close(), move(key))));

/** The line: the steps shown on the path, a chevron between two; apart, the current one when the path does not show it; at its end, the menu. */
function Line(options: WorkflowPathOptions, move: Moving): HTMLElement {
  const { steps, label, menuLabel } = options;
  const track = steps.filter((entry) => entry.onPath).flatMap((entry, place) => [place > 0 && Icon('chevron-right', { size: 'small' }), StepOnLine(entry, move)]);
  const apart = steps.filter((entry) => entry.here && !entry.onPath).map((entry) => Here(entry));
  const more = h('button', { class: 'workflow-path__step workflow-path__step--more', type: 'button', title: menuLabel, 'aria-label': menuLabel }, Icon('ellipsis', { size: 'small' }), Icon('chevron-down', { size: 'small' }));
  return h('nav', { class: 'workflow-path__line', 'aria-label': label }, h('span', { class: 'workflow-path__track' }, track), apart, opens(more, options, move));
}

/** The current step alone, as a button in its colour that opens the menu: what is shown where the line does not fit. */
function Folded(options: WorkflowPathOptions, move: Moving): Child {
  return options.steps.filter((entry) => entry.here).map((entry) => {
    const button = h('button', { class: cx('workflow-path__current', toneClass(entry.tone)), type: 'button', title: options.label }, entry.icon && Icon(entry.icon, { size: 'small' }), Label(entry.name), Icon('chevron-down', { size: 'small' }));
    return opens(button, options, move);
  });
}

/** Whether a box is as wide as what it holds: an item of a row of flex boxes that does not grow, whose width is that of its content. */
function hugs(box: HTMLElement): boolean {
  const own = getComputedStyle(box);
  const outer = box.parentElement && getComputedStyle(box.parentElement);
  return !!outer && outer.display.endsWith('flex') && !outer.flexDirection.startsWith('column') && own.flexGrow === '0' && own.flexBasis === 'auto';
}

/** What lays out the line the path is on: its parent, or further up, past each box that hugs what it holds, which gives no room of its own. */
function lineOf(root: HTMLElement): HTMLElement | null {
  let box = root.parentElement;
  while (box?.parentElement && hugs(box)) box = box.parentElement;
  return box;
}

/** The room what follows the path takes on that line: each element after it, up to the box that lays the line out, and the gap before each. */
function following(root: HTMLElement, line: HTMLElement): number {
  let width = 0;
  for (let at: Element = root; at !== line && at.parentElement; at = at.parentElement) {
    const gap = parseFloat(getComputedStyle(at.parentElement).columnGap) || 0;
    for (let next = at.nextElementSibling; next; next = next.nextElementSibling) width += gap + next.getBoundingClientRect().width;
  }
  return width;
}

/**
 * Shows the steps whole where they fit in the room of the line the path is on, with what follows it, and the current step alone where they do not;
 * decided again when that room changes. Steps wider by less than half a pixel, which only rounding makes, fit.
 */
function fitted(root: HTMLElement, steps: HTMLElement): void {
  let room = -1;
  const fit = (line: HTMLElement, width: number): void => {
    if (width === room) return;
    room = width;
    // The steps are measured as they stand when shown: on one line, as wide as they are.
    root.classList.remove('workflow-path--folded');
    root.classList.toggle('workflow-path--folded', steps.getBoundingClientRect().width + following(root, line) > width + 0.5);
  };
  const watching = new ResizeObserver(([entry]) => entry && fit(entry.target as HTMLElement, entry.contentRect.width));
  requestAnimationFrame(() => {
    const line = lineOf(root);
    if (line) watching.observe(line);
  });
}

/** Where a thread stands in the workflow, and the way to every other step: a path where there is room for it, the current step and its menu otherwise. */
export function WorkflowPath(options: WorkflowPathOptions): HTMLDivElement {
  const awaited = (key: string): Element[] => [...root.querySelectorAll(`[data-step="${key}"], .workflow-path__current`)];
  /** Moves the thread to a step, which is awaited until it stands there. */
  const move: Moving = (key) => {
    const moving = (now: boolean): void => {
      root.inert = now;
      for (const step of awaited(key)) step.classList.toggle('workflow-path__step--awaited', now);
    };
    moving(true);
    void Promise.resolve().then(() => options.onMove(key)).finally(() => moving(false));
  };
  const line = Line(options, move);
  const root = h('div', { class: 'workflow-path' }, line, Folded(options, move));
  fitted(root, line);
  return root;
}
