// What the menu shows folded, in this browser: the boards that split into sub-boards the member closed (decision 0117), open until
// they close one, so that its sub-boards are seen first.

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

