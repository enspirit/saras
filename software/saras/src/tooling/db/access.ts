// What a statement touches, named for the log (decision 0062): whether it reads or changes state,
// which tables, and which columns of the state of the fetching (doc/6-fetching.md). Essential state
// is what a member or the spec says of a mailbox, a folder, an email; accidental state is how a host
// names what it holds, and the bookkeeping of the server (the clock, the migrations). It reads the
// SQL, and never a value: a parameter is not logged. Best effort: a classification, not a parser.

/** The columns of the essential state of the fetching that a log names, by table. */
const ESSENTIAL: Record<string, string[]> = {
  accounts: ['folder', 'fetch_days', 'unread_only', 'last_sync_at', 'last_error', 'fetch_after', 'config_enc'],
  folder_marks: ['mark', 'behind', 'whole_at'],
};

/** Tables that are accidental: the clock's bookkeeping, and the migrations of the schema. */
const ACCIDENTAL_TABLES = ['scheduled_tasks', 'schema_migrations'];


/** Words that follow FROM, INTO, UPDATE or JOIN and name no table. */
const NOT_TABLES = new Set(['unnest', 'jsonb_to_recordset', 'values', 'lateral', 'select', 'only', 'set']);

// An UPDATE may name an alias before its SET (`UPDATE threads t SET`): the alias is not a keyword.
const UPDATES = /\bupdate\s+\w+(\s+(?!set\b)\w+)?\s+set\b/i;
const CHANGES = new RegExp(`\\b(insert\\s+into|delete\\s+from|create|alter|drop|truncate)\\b|${UPDATES.source}`, 'i');

/** What a statement asks of the state, as a verb of the chart: read, write (insert), set (update), delete. */
export type Op = 'read' | 'write' | 'set' | 'delete';

export const opOf = (sql: string): Op =>
  /\binsert\s+into\b/i.test(sql) ? 'write' : UPDATES.test(sql) ? 'set' : /\bdelete\s+from\b/i.test(sql) ? 'delete' : 'read';

export interface Access {
  verb: 'read' | 'changed';
  op: Op;
  kind: 'essential' | 'accidental';
  tables: string[];
  columns: string[];
}

/** The tables a statement names, in the order they are named, each once. */
export function tablesOf(sql: string): string[] {
  const named = [...sql.matchAll(/\b(?:from|into|update|join)\s+([a-z_]+)\b(?!\()/gi)].map((match) => match[1]!.toLowerCase());
  return [...new Set(named.filter((name) => !NOT_TABLES.has(name)))];
}

const wordIn = (sql: string, word: string): boolean => new RegExp(`\\b${word}\\b`, 'i').test(sql);

/** What a statement does to which of the state: its verb, its kind of state, its tables and the columns named of them. */
export function accessOf(sql: string): Access {
  const tables = tablesOf(sql);
  const columns = tables.flatMap((table) => ESSENTIAL[table] ?? []).filter((column) => wordIn(sql, column));
  // Accidental is the server's own bookkeeping, by table: its clock and its migrations. An email or a thread is essential state, even
  // where its statement names the host's identifier of it.
  const accidental = tables.some((table) => ACCIDENTAL_TABLES.includes(table));
  return { verb: CHANGES.test(sql) ? 'changed' : 'read', op: opOf(sql), kind: accidental ? 'accidental' : 'essential', tables, columns };
}
