// Names for the identifiers of the logs, for whoever reads them in development (decision 0062): a
// mailbox, a thread or a run read as `brisk-otter` rather than as a number or a UUID. The same
// number always gets the same name, and a name is never a secret: it is made from the number alone.
// Off by default, and on only where LOG_NAMES says so (env/devel.env): production logs the numbers.

const ADJECTIVES = ['amber', 'brisk', 'calm', 'dusty', 'eager', 'fancy', 'gentle', 'hardy', 'ivory', 'jolly', 'keen', 'lively', 'mellow', 'nimble', 'odd', 'plucky', 'quiet', 'rapid', 'sunny', 'tidy', 'vivid', 'witty', 'young', 'zesty', 'bold', 'crisp', 'deft', 'fresh', 'glad', 'lucid', 'merry', 'steady'];
const NOUNS = ['otter', 'heron', 'fox', 'lynx', 'badger', 'finch', 'gecko', 'hare', 'ibex', 'koala', 'lark', 'marten', 'newt', 'osprey', 'panda', 'quail', 'raven', 'seal', 'tern', 'vole', 'wren', 'yak', 'bison', 'crane', 'dove', 'elk', 'falcon', 'gull', 'hawk', 'iguana', 'jay', 'kite'];

/** FNV-1a, 32 bits: the same text always gives the same number, on every server and at every start. */
function hashOf(text: string): number {
  let hash = 0x811c9dc5;
  for (const char of text) hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193) >>> 0;
  return hash >>> 0;
}

/** The name of a value of a kind: two words, 1,024 of them. `nameOf('mailbox', 7)` is the same name on every run. */
export function nameOf(kind: string, value: unknown): string {
  const hash = hashOf(`${kind}:${String(value)}`);
  return `${ADJECTIVES[hash % ADJECTIVES.length]}-${NOUNS[Math.floor(hash / ADJECTIVES.length) % NOUNS.length]}`;
}

/** The log fields that hold an identifier, and the kind each names: what they show as in development. */
export const NAMED_FIELDS: Record<string, string> = { mailbox: 'mailbox', member: 'member', organization: 'organization', thread: 'thread', threads: 'thread', email: 'email', run: 'run', req: 'req' };
