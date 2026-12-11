// An operation, as the browser knows it: what a member does that changes the state of saras, as
// an object. It says its name, which is the specification's, and what it makes the browser forget
// of what it keeps (./kept.ts); `call` asks the server for it. Nothing calls `call` but `run`,
// here: a page runs an operation, it does not call it. What only reads stays a function.
//
// The server has the same notion (src/domain/operation.ts), and the two share only the name.
// Every change a member makes goes through `run`: what all of them need, once, is written here.
import { forgetAhead } from './ahead.ts';
import { forget } from './kept.ts';
import type { Forgotten } from './kept.ts';

export interface Operation<Given extends unknown[], Result> {
  /** Its name in the specification (tests/operations/specification), or its own when one request carries several. */
  name: string;
  /** What it changes of what the browser keeps: forgotten once it has run. Nothing, for most of the day's work. */
  forgets?: Forgotten;
  call: (...given: Given) => Promise<Result>;
}

/** Declares an operation. */
export const operation = <Given extends unknown[], Result>(declared: Operation<Given, Result>): Operation<Given, Result> => declared;

/**
 * Runs an operation. What it says it changes is forgotten whether the server did it or refused:
 * a request that failed half-way may have been done, and asking again costs one reading.
 * What was read ahead (./ahead.ts) is forgotten whatever the operation: it is the day's work, which any of them may change.
 */
export async function run<Given extends unknown[], Result>(operation: Operation<Given, Result>, ...given: Given): Promise<Result> {
  try {
    return await operation.call(...given);
  } finally {
    forgetAhead();
    if (operation.forgets) forget(operation.forgets);
  }
}
