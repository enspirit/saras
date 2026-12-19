/**
 * Something that opens under a button, above everything else on the page. It is a popover of
 * the browser's own: shown in the top layer, where no scrolling area or panel can cut it, and
 * closed by the browser on a click elsewhere or on Escape. It is tied to its button by CSS
 * anchor positioning (see `[popover]` in design/base.css), which also moves it where there is room.
 * `make` builds what opens, and is handed the way to close it; what is returned toggles it.
 * It opens from the edge of the button where it starts, towards the end; `end`, from the edge where
 * it ends, towards the start: what a button at the end of a line, a column or a card opens stays in it.
 */

/** The edge of its button that what opens is flush with. */
export type PopoverAlign = 'start' | 'end';
let made = 0;

/** The last press on the page, seen before anything else sees it: what a popover closed by a touch elsewhere asks. */
let pressed: { at: number; touch: boolean; target: EventTarget | null } | null = null;
/** Starts watching the presses, once, when a first popover opens. */
function watchPresses(): void {
  if (pressed) return;
  pressed = { at: 0, touch: false, target: null };
  document.addEventListener('pointerdown', (event) => void (pressed = { at: event.timeStamp, touch: event.pointerType !== 'mouse', target: event.target }), true);
}

/**
 * A finger that taps beside an open popover closes it, and does nothing else: the tap that follows is not a press on what was under it,
 * an email opened behind a menu. A mouse keeps its click, which a pointer aims.
 */
function swallowTheTapThatCloses(opened: HTMLElement, button: HTMLElement): void {
  const { target, touch, at } = pressed ?? { at: 0, touch: false, target: null };
  if (!touch || !(target instanceof Node) || opened.contains(target) || button.contains(target) || performance.now() - at > 1000) return;
  const swallow = (event: Event): void => (event.preventDefault(), event.stopPropagation());
  window.addEventListener('click', swallow, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', swallow, true), 600);
}

/** Where a browser without anchor positioning puts what opens: under its button, by the numbers. */
function placeUnder(button: HTMLElement, opened: HTMLElement, align: PopoverAlign): void {
  // A sheet, on a phone, is placed by its CSS alone: it is not under its button (`--popover-placed`, menu.css).
  if (CSS.supports('position-area', 'bottom') || getComputedStyle(opened).getPropertyValue('--popover-placed').trim() === 'sheet') return;
  const { left, right, bottom } = button.getBoundingClientRect();
  const from = align === 'end' ? Math.max(0, right - opened.offsetWidth) : left;
  Object.assign(opened.style, { left: `${from}px`, top: `${bottom}px` });
}

/** Shows what was made as a popover anchored to the button, or to the frame it is in; when it closes, however it does, it is taken away. */
function show(anchor: HTMLElement, button: HTMLElement, opened: HTMLElement, align: PopoverAlign, closed: () => void, by: HTMLElement): void {
  const name = `--popover-${(made += 1)}`;
  by.style.setProperty('anchor-name', name);
  opened.style.setProperty('position-anchor', name);
  opened.popover = 'auto';
  watchPresses();
  opened.dataset.align = align;
  opened.addEventListener('beforetoggle', (event) => void ((event as ToggleEvent).newState === 'closed' && swallowTheTapThatCloses(opened, button)));
  opened.addEventListener('toggle', (event) => {
    if ((event as ToggleEvent).newState !== 'closed') return;
    opened.remove();
    by.style.removeProperty('anchor-name');
    button.setAttribute('aria-expanded', 'false');
    closed();
  });
  anchor.appendChild(opened).showPopover();
  placeUnder(by, opened, align);
  button.setAttribute('aria-expanded', 'true');
}

/** `by`: what it opens under, its button unless that is in a frame (a `Joined`), which it is then flush with, as it is with a button alone. */
export function popover(anchor: HTMLElement, button: HTMLElement, make: (close: () => void) => HTMLElement, align: PopoverAlign = 'start', by: HTMLElement = button): () => void {
  let open: HTMLElement | null = null;
  // A press on the button of an open popover closes it, as a click elsewhere does: the click that follows must not open it again.
  let pressedWhileOpen = false;
  button.addEventListener('pointerdown', () => (pressedWhileOpen = open !== null));
  return () => {
    const reopening = pressedWhileOpen;
    pressedWhileOpen = false;
    if (open) return open.hidePopover();
    if (reopening) return;
    open = make(() => open?.hidePopover());
    show(anchor, button, open, align, () => (open = null), by);
  };
}
