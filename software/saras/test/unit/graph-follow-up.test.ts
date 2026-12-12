// A reply written, over Microsoft Graph, in a thread we began (decision 0072): the email we had the mailbox begin is known by its
// Message-ID alone, and Graph is asked which message carries it before it is replied to. One Graph gave us is replied to by its number.
// Run alone with
//   node --test test/unit/graph-follow-up.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Email } from '../../src/domain/model/email.ts';
import type { Sender } from '../../src/domain/model/mailbox.ts';
import type { OutgoingReply } from '../../src/domain/model/reply.ts';
import { createGraphProvider } from '../../src/tooling/mail/graph.ts';

const json = (body: unknown): Response => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

/** Graph, as far as a reply asks it: it finds one message by its Message-ID, and says each path it was asked. */
function graph(asked: string[]): typeof fetch {
  return (async (url: string | URL | Request) => {
    const path = decodeURIComponent(String(url).replace('https://graph.microsoft.com/v1.0', ''));
    asked.push(path);
    if (path.startsWith('/me/messages?')) return json({ value: path.includes("eq '<begun@corp.example>'") ? [{ id: 'graph-7' }] : [] });
    return path.endsWith('/send') ? new Response(null, { status: 202 }) : json({ id: 'draft-1', body: { content: '' }, internetMessageId: '<reply@corp.example>' });
  }) as typeof fetch;
}

const reply = (email: Partial<Email>): OutgoingReply => ({ email: email as Email, to: ['lea@fournil.example'], cc: [], bcc: [], html: '<p>Any news?</p>', language: 'en', messageId: '<ours@corp.example>', files: [] });
const sending = (asked: string[]) => createGraphProvider({} as Sender, { getAccessToken: async () => 'token', fetchImpl: graph(asked) });

test('a reply to an email we began is written to the message that carries its Message-ID', async () => {
  const asked: string[] = [];
  await sending(asked).send(reply({ providerId: '<begun@corp.example>', messageId: '<begun@corp.example>' }));
  assert.match(asked[0]!, /^\/me\/messages\?\$select=id&\$top=1&\$filter=internetMessageId eq '<begun@corp.example>'$/);
  assert.equal(asked[1], '/me/messages/graph-7/createReply');
});

test('a reply to an email Graph gave us is written to it by its number, and nothing is asked first', async () => {
  const asked: string[] = [];
  await sending(asked).send(reply({ providerId: 'graph-3', messageId: '<theirs@fournil.example>' }));
  assert.equal(asked[0], '/me/messages/graph-3/createReply');
});

test('when Graph has no message for it, the reply is refused, and the failure names nothing of the mail', async () => {
  const failed = await sending([]).send(reply({ providerId: '<gone@corp.example>', messageId: '<gone@corp.example>' })).catch((e: Error) => e);
  assert.ok(failed instanceof Error && !failed.message.includes('gone@'));
});
