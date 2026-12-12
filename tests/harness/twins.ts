// The twins scanner: two modules whose operations are the same but for the thing they name are
// one concept modelled twice (SendReply and SendNewEmail, UndoSendReply and UndoSendNewEmail…).
// Pure: it is given the names of the operations of each module.

export interface Exception {
  /** The two modules allowed to have twins. */
  modules: [string, string];
  /** The decision that says why they are two, or what will make them one. */
  why: string;
  /** The twins allowed, one by one, each with what it does that its twin cannot: one that is not listed is flagged, whatever their number. */
  operations: Record<string, string>;
}

/** The words of a name: `SendReplyNow` is Send, Reply, Now. */
const words = (name: string): string[] => name.match(/[A-Z][a-z0-9]*/g) ?? [];

/** How many words two lists start with in common. */
const shared = (a: string[], b: string[]): number => {
  let count = 0;
  while (count < Math.min(a.length, b.length) && a[count] === b[count]) count++;
  return count;
};

/** Two names are twins when they start with the same verb and differ by the thing named alone: two words at most. */
export function areTwins(one: string, other: string): boolean {
  const [a, b] = [words(one), words(other)];
  const start = shared(a, b);
  if (start === 0 || one === other) return false;
  const end = shared(a.slice(start).reverse(), b.slice(start).reverse());
  return a.length - start - end <= 2 && b.length - start - end <= 2;
}

/** The operations of a module that have a twin in another. */
const withATwin = (names: string[], others: string[]): string[] => names.filter((name) => others.some((other) => areTwins(name, other)));

/** The twins of two modules, as pairs can be made of them: the shorter of the two lists. */
export function twinsOf(one: string[], other: string[]): string[] {
  const [mine, theirs] = [withATwin(one, other), withATwin(other, one)];
  return mine.length <= theirs.length ? mine : theirs;
}

/** The twins a pair of modules is allowed: none when the pair is no exception. */
const allowedOf = (a: string, b: string, exceptions: Exception[]): string[] | undefined => {
  const found = exceptions.find(({ modules }) => modules.includes(a) && modules.includes(b) && a !== b);
  return found && Object.keys(found.operations);
};

/** The pairs of modules with more twins than allowed, as a reader would be told. Create, Edit and Delete are three. */
export function twinModules(operations: Record<string, string[]>, exceptions: Exception[] = [], most = 4): string[] {
  const modules = Object.keys(operations).sort();
  return modules.flatMap((a, at) =>
    modules.slice(at + 1).flatMap((b) => {
      const allowed = allowedOf(a, b, exceptions);
      const rest = (module: string): string[] => (operations[module] ?? []).filter((name) => !allowed?.includes(name));
      const twins = twinsOf(rest(a), rest(b));
      if (twins.length <= (allowed ? 0 : most)) return [];
      return [`${a} and ${b} have ${twins.length} operations that differ by what they name alone (${twins.sort().join(', ')}): one concept modelled twice? Generalise it, or say why not in a decision and list each as an exception, with what it does that its twin cannot (tests/harness/check.ts)`];
    }),
  );
}
