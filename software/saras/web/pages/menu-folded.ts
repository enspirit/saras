// What the menu shows folded, in this browser: the boards that split into sub-boards the member closed (decision 0117), open until
// they close one, so that its sub-boards are seen first; and whether the menu itself is closed.

const STORAGE_KEY = 'saras.folded';

/** The numbers of the boards closed in the menu. */
function folded(): number[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(kept) ? kept.filter((id): id is number => typeof id === 'number') : [];
  } catch {
    return [];
  }
}

/** Whether the sub-boards of a board are shown in the menu. */
export const isUnfolded = (id: number): boolean => !folded().includes(id);

/** Keeps whether the sub-boards of a board are shown in the menu. */
export function unfold(id: number, open: boolean): void {
  const others = folded().filter((one) => one !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(open ? others : [...others, id]));
  } catch {
    // Without storage the choice is not kept: every board is open.
  }
}


// Whether the menu itself is closed, on a wide screen: a rail of its icons, so that a board has the room. A small screen has its bar instead.
const CLOSED_KEY = 'saras.menu.closed';

/** What the browser kept; without storage, the menu opens. */
function keptClosed(): boolean {
  try {
    return localStorage.getItem(CLOSED_KEY) === 'true';
  } catch {
    return false;
  }
}

let closed = keptClosed();

/** Whether the member closed the menu, in this browser. */
export const menuClosed = (): boolean => closed;

/** Keeps whether the menu is closed: in this browser, and for this visit at least when it keeps nothing. */
export function closeMenu(now: boolean): void {
  closed = now;
  try {
    if (now) localStorage.setItem(CLOSED_KEY, 'true');
    else localStorage.removeItem(CLOSED_KEY);
  } catch {
    // Without storage the choice holds until the page is loaded again.
  }
}
