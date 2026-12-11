// What the server tells its operator: one JSON object per line on the standard output (JSON
// Lines), with `time`, `level` and `msg`, then what the line is about. Every line passes
// through tooling/redaction.ts. See doc/decisions/0012 for what is logged and what never is.
import { AsyncLocalStorage } from 'node:async_hooks';
import { redacted } from './redaction.ts';
import { NAMED_FIELDS, nameOf } from './names.ts';

export const LEVELS = ['trace', 'debug', 'info', 'warn', 'error'] as const;
export type Level = (typeof LEVELS)[number];
export type Fields = Record<string, unknown>;
type Write = (line: string) => void;

export const isLevel = (name: string): name is Level => (LEVELS as readonly string[]).includes(name);

const toStandardOutput: Write = (line) => void process.stdout.write(`${line}\n`);

/** Nothing is written until the server starts logging: an application that a test starts says nothing. */
let write: Write | null = null;
let threshold: Level = 'info';
/** Whether identifiers are shown by their names, for development (tooling/names.ts). */
let names = false;
/** Which events are written, by their category (the first word of the event: `operation`, `state`…); none given: all of them. */
let events: string[] = [];

/** What every line logged while something runs is about: the request, the job, the mailbox. */
const within = new AsyncLocalStorage<Fields>();

export function startLogging(level: Level = 'info', to: Write = toStandardOutput, options: { names?: boolean; events?: string[] } = {}): void {
  threshold = level;
  write = to;
  names = options.names ?? false;
  events = options.events ?? [];
}

/** The category of an event: the first word of its name, which is what a filter names (`state` of `state.changed`). */
export const categoryOf = (msg: string): string => msg.match(/^[^.:\s]+/)?.[0] ?? msg;

/** Whether an event is written, given the categories asked for. */
const wanted = (msg: string): boolean => events.length === 0 || events.includes(categoryOf(msg));

/** The identifiers of a line by their names, where the server was asked for names: a list of numbers, one name each. */
const named = (fields: Fields): Fields =>
  Object.fromEntries(
    Object.entries(fields).map(([name, value]) => [
      name,
      NAMED_FIELDS[name] === undefined ? value : Array.isArray(value) ? value.map((item) => nameOf(NAMED_FIELDS[name]!, item)) : value === undefined ? value : nameOf(NAMED_FIELDS[name]!, value),
    ]),
  );

/** Whether a line of this level would be written: spares the work of saying what nobody reads. */
export const logs = (level: Level): boolean => write !== null && LEVELS.indexOf(level) >= LEVELS.indexOf(threshold);

function lineOf(level: Level, msg: string, fields: Fields): string {
  const head = { time: new Date().toISOString(), level, msg: redacted(msg), category: categoryOf(msg) };
  // The head comes first and is nobody else's to set.
  const all = { ...within.getStore(), ...fields };
  return JSON.stringify(Object.assign({}, head, redacted(names ? named(all) : all), head));
}

function tell(level: Level, msg: string, fields: Fields = {}): void {
  if (!logs(level) || !wanted(msg)) return;
  try {
    write?.(lineOf(level, msg, fields));
  } catch {
    // Logging never fails what it tells of: the line is lost.
  }
}

export const log = {
  trace: (msg: string, fields?: Fields): void => tell('trace', msg, fields),
  debug: (msg: string, fields?: Fields): void => tell('debug', msg, fields),
  info: (msg: string, fields?: Fields): void => tell('info', msg, fields),
  warn: (msg: string, fields?: Fields): void => tell('warn', msg, fields),
  error: (msg: string, fields?: Fields): void => tell('error', msg, fields),
};

/** What every line logged here is about, as it stands: the request, the job, the operation, the mailbox. */
export const current = (): Fields => within.getStore() ?? {};

/** Runs something, every line logged meanwhile carrying these fields, however deep it is logged from. */
export const about = <T>(fields: Fields, run: () => T): T => within.run({ ...within.getStore(), ...fields }, run);
