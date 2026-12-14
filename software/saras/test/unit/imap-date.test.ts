// An email read from an IMAP server is dated when it came into the mailbox (INTERNALDATE), as Gmail and
// Microsoft date theirs; by its Date header only when the server says nothing of it (decision 0085).
// Run alone with
//   node --test test/unit/imap-date.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { simpleParser } from 'mailparser';
import { parsedToEmail } from '../../src/tooling/mail/imap/message.ts';

const RAW = ['From: paul@autre.example', 'To: me@corp.example', 'Subject: Bonjour', 'Date: Mon, 14 Dec 2026 09:00:00 +0000', '', 'Bonjour.'].join('\r\n');
const CAME_IN = '2026-12-14T11:00:00.000Z';

const CASES: [string, Date | string | undefined, string][] = [
  ['delivered late: when it came in, not when it was written', new Date(CAME_IN), CAME_IN],
  ['the server tells it as text', CAME_IN, CAME_IN],
  ['the server says nothing of it: its Date header', undefined, '2026-12-14T09:00:00.000Z'],
  ['the server says what is no time: its Date header', 'not a date', '2026-12-14T09:00:00.000Z'],
];

for (const [name, internal, date] of CASES) {
  test(name, async () => assert.equal(parsedToEmail(await simpleParser(RAW), 'v:1', internal).date, date));
}
