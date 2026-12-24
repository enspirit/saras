// An operation: what changes the state of saras, as an object. It says its name, which is the
// specification's, and who starts the transaction it changes the state in; `call` performs it.
// Nothing calls `call` but `run`, here: a route, the clock and a test run an operation, they
// do not call it. What several operations have in common stays a function, called by each
// within its own run.
import { randomUUID } from 'node:crypto';
import { isAlreadyKept, isDeadlock } from '../tooling/db.ts';
import { span } from '../tooling/events.ts';
import { current } from '../tooling/log.ts';
import type { Db } from '../tooling/db.ts';
import { Refusal } from './refusal.ts';
import type { Transacted, Untransacted, World } from './world.ts';

/**
 * Who starts the transaction an operation changes the state in, as in startback:
 *
 *  - before_call: the runner, right before `call`. Everything the operation reads and writes is
 *    in that one transaction, committed when it returns and rolled back when it throws, a
 *    refusal included. It reaches nothing outside saras.
 *  - within_call: the operation itself, as part of what it does: one that reaches a mailbox,
 *    the LLM or a mail host on the way, which no transaction is held open for nor takes back.
 */
export type TransactionPolicy = 'before_call' | 'within_call';

/** The world an operation is called in, by its policy. */
interface Worlds {
  before_call: Transacted;
  within_call: Untransacted;
}

export interface Operation<P extends TransactionPolicy, Given extends unknown[], Result> {
  name: string;
  transactionPolicy: P;
  call: (world: Worlds[P], ...given: Given) => Promise<Result>;
}

type Declared<P extends TransactionPolicy, Given extends unknown[], Result> = Pick<Operation<P, Given, Result>, 'name' | 'call'>;

/** Declares an operation. One that says no policy is run in a transaction: before_call. */
export function operation<Given extends unknown[], Result>(declared: Declared<'before_call', Given, Result> & { transactionPolicy?: 'before_call' }): Operation<'before_call', Given, Result>;
export function operation<Given extends unknown[], Result>(declared: Declared<'within_call', Given, Result> & { transactionPolicy: 'within_call' }): Operation<'within_call', Given, Result>;
export function operation(declared: { name: string; transactionPolicy?: TransactionPolicy; call: unknown }): unknown {
  return { transactionPolicy: 'before_call', ...declared };
}

/** What running an operation in a transaction needs of the world: what the operation reaches, on a database a transaction can be opened on. */
export type Transactable = Omit<Transacted, 'db'> & { db: Pick<Db, 'transaction'> };

type Runnable<Given extends unknown[], Result> = Operation<'before_call', Given, Result> | Operation<'within_call', Given, Result>;

/** Runs an operation in the world, as its policy says. */
export function run<Given extends unknown[], Result>(world: Transactable, operation: Operation<'before_call', Given, Result>, ...given: Given): Promise<Result>;
export function run<Given extends unknown[], Result>(world: World, operation: Runnable<Given, Result>, ...given: Given): Promise<Result>;
export function run<Given extends unknown[], Result>(world: Transactable | World, operation: Runnable<Given, Result>, ...given: Given): Promise<Result> {
  // Who asked for it: a request of a member or of the software, a job of the clock, or the server itself.
  const { req, job, probe } = current();
  const trigger = req !== undefined ? 'request' : job !== undefined ? 'job' : 'server';
  // What the health check runs is trace: it is asked every few seconds (decision 0062).
  return span('operation', { operation: operation.name, run: randomUUID(), trigger }, () => performed(world, operation, ...given).catch(refusedWhenAlreadyKept), probe ? 'trace' : 'debug');
}

function performed<Given extends unknown[], Result>(world: Transactable | World, operation: Runnable<Given, Result>, ...given: Given): Promise<Result> {
  if (operation.transactionPolicy === 'within_call') return operation.call(world as World, ...given);
  const { vault, config, attempts } = world;
  const once = (): Promise<Result> => world.db.transaction((tx) => operation.call({ db: tx, vault, config, attempts }, ...given));
  // Taken back whole, and having reached nothing outside saras, it is run again: whoever asked has nothing to know of it.
  return once().catch((e: unknown) => (isDeadlock(e) ? once() : Promise.reject(e)));
}

/**
 * Two who do the same at the same moment both find the state free, and the database keeps the first only: the second
 * is refused, as it would have been a moment later, not failed. An operation checks first, to say which clause refuses;
 * this is what is said when the check could not see it.
 */
function refusedWhenAlreadyKept(thrown: unknown): never {
  throw isAlreadyKept(thrown) ? new Refusal('conflict', 'request.sameMoment') : thrown;
}
