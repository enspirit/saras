// The number of the new email being written. It has none until the server keeps something of it: what is written, or a file. The
// interface keeps what is written by itself while the member attaches a file, so two calls may each be the first: they are made one
// after the other until one is answered with a number, which the next then names. Once it has its number, nothing waits.

/** What an answer of the server says of the new email it kept: its number. */
interface Numbered {
  id?: number;
}

/** The number of a new email, and what asks the server by it. */
export interface NumberOfNewEmail {
  /** Its number, when the server keeps it. */
  known: () => number | undefined;
  /** Asks the server, with its number when it has one; told its number by the answer when it had none. */
  ask: <T extends Numbered>(call: (id: number | undefined) => Promise<T>) => Promise<T>;
  /** The server keeps nothing of it any more: it has no number, until it is kept again. */
  forget: () => void;
}

/** The number of a new email, from the one it opens with: `begun` is told the number it gets, and that it lost it. */
export function numberFrom(id: number | undefined, begun: (id: number | undefined) => void = () => {}): NumberOfNewEmail {
  let known = id;
  let last: Promise<unknown> = Promise.resolve();
  const first = async <T extends Numbered>(call: (id: number | undefined) => Promise<T>): Promise<T> => {
    const answer = await call(known);
    if (known === undefined && answer.id !== undefined) begun((known = answer.id));
    return answer;
  };
  const ask: NumberOfNewEmail['ask'] = (call) => {
    if (known !== undefined) return call(known);
    const mine = last.catch(() => undefined).then(() => first(call));
    last = mine;
    return mine;
  };
  return { known: () => known, ask, forget: () => (known !== undefined ? begun((known = undefined)) : undefined) };
}
