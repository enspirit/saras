// What the browser reads ahead of the page that will need it: a thread and its emails, asked of the
// server when a member is about to open them, so that the page that shows them does not wait for
// the server one request after the other. Decision 0070.
//
// A reading asked ahead answers the page once, and for a few seconds only: it is the reading the
// page would have made, a moment early. Nothing of it outlives an operation the member runs, nor
// who is signed in (./operation.ts, ./kept.ts).

/** How long a reading asked ahead answers for, in milliseconds: the time between a pointer resting on a card and its click, with room. */
export const AHEAD_FOR = 10_000;

interface Asked {
  answer: Promise<unknown>;
  since: number;
}

const every: Map<unknown, Asked>[] = [];

/** What was asked too long ago is dropped, whoever asks next: nothing of a mail stays that no page took. */
const pruned = (now: number): void => every.forEach((asked) => asked.forEach(({ since }, key) => now - since >= AHEAD_FOR && asked.delete(key)));

/**
 * A reading of the server by a number, in two ways: `ahead` asks it before a page needs it, once for those asking together;
 * `read` is the page's, answered by what was asked ahead when it was, and by the server otherwise. What was asked ahead is
 * read once: the page shown again asks the server. A reading that failed ahead is asked again by the page, which says the failure.
 */
export function readAhead<T>(ask: (id: number) => Promise<T>, now: () => number = Date.now) {
  const asked = new Map<number, Asked>();
  every.push(asked as Map<unknown, Asked>);
  const ahead = (id: number): Promise<T> => {
    pruned(now());
    const have = asked.get(id);
    if (have) return have.answer as Promise<T>;
    const mine: Asked = { answer: ask(id), since: now() };
    asked.set(id, mine);
    mine.answer.catch(() => asked.get(id) === mine && asked.delete(id));
    return mine.answer as Promise<T>;
  };
  const read = (id: number): Promise<T> => {
    pruned(now());
    const have = asked.get(id);
    asked.delete(id);
    return have ? (have.answer as Promise<T>) : ask(id);
  };
  return { ahead, read };
}

const others: (() => void)[] = [];

/**
 * Something a page holds of the day's work for the page that follows it, as the board on screen: forgotten when what was read ahead is,
 * so that nothing held before a change is shown after it.
 */
export function heldForNext<T>(): { get: () => T | null; set: (value: T) => void } {
  let held: T | null = null;
  others.push(() => (held = null));
  return { get: () => held, set: (value) => void (held = value) };
}

/** Forgets what was read ahead, and what a page held for the next: the next page asks the server. */
export function forgetAhead(): void {
  every.forEach((asked) => asked.clear());
  others.forEach((forget) => forget());
}
