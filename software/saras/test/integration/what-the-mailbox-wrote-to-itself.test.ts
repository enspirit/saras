// What the mailbox's own address wrote to it arrives as any email does, whatever the kind of
// mailbox: an application that sends in its name (an ERP, a scanner) writes from that address to
// it, and the email is in its inbox only. Gmail is asked for it as for any other: asked without
// what it wrote (`-from:me`), it never listed one (doc/7-us-and-them.md, "The scanner sends a scan").
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mailboxInTurns } from '../support/fetched-in-turns.ts';
import type { Kind } from '../support/fetched-in-turns.ts';
import { received } from '../support/mail-of-a-host.ts';

const KINDS: Kind[] = ['imap', 'google', 'microsoft'];

for (const kind of KINDS) {
  test(`${kind}: an email the mailbox's own address wrote to it is fetched`, async () => {
    const box = await mailboxInTurns(kind, [received('from-our-erp', 2, { fromMe: true }), received('from-a-customer', 1)]);
    try {
      const { result } = await box.fetch();
      assert.equal(result.error, null);
      assert.deepEqual(await box.received(), ['from-a-customer', 'from-our-erp']);
    } finally {
      await box.stop();
    }
  });
}
