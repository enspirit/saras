// Whose an email is, is said in one place: the central module of the sides (src/domain/emails/computations/sides.ts, decision 0080).
// No statement elsewhere reads whether an email was sent, or compares who wrote it with the mailboxes of the organisation, but what
// keeps the emails a mailbox sent; and no page of the browser decides from it: the server tells the side. Run alone with
//   node --test test/unit/sides.test.ts
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';

const root = join(import.meta.dirname, '../..');
const SIDES = 'src/domain/emails/computations/sides.ts';

/** Where the fact is kept, and told as it is: what a fetch and a hand-over keep of what a mailbox sent, and the line of an email. */
const KEEP = ['src/domain/emails/state/fetched.ts', 'src/domain/emails/state/sent-replies.ts', 'src/domain/emails/state/begun-threads.ts', 'src/domain/emails/state/email-summaries.ts'];

/** An email of a statement read as sent, or its writer sought among the mailboxes; an email of a page read as sent. */
const IN_A_STATEMENT = /\b[a-z]\.sent\b|\}\.sent\b|\bAND sent\b|from_addr\) IN \(/;
const IN_A_PAGE = /\b(e|email|emails?\[[^\]]*\]|row)\.sent\b/;

const holding = (glob: string, pattern: RegExp): string[] =>
  globSync(join(root, glob)).map((path) => relative(root, path)).filter((path) => pattern.test(readFileSync(join(root, path), 'utf8')));

test('no statement tells us from them outside the central module, but what keeps what a mailbox sent', () => {
  assert.deepEqual(holding('src/domain/**/*.ts', IN_A_STATEMENT).filter((path) => path !== SIDES && !KEEP.includes(path)), []);
});

test('no page decides from whether an email was sent: it reads the side the server tells', () => {
  assert.deepEqual(holding('web/pages/**/*.ts', IN_A_PAGE), []);
});

test('the check sees the central module', () => {
  assert.deepEqual(holding(SIDES, IN_A_STATEMENT), [SIDES]);
});
