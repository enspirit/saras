// What a forward begins with: its subject says it forwards, once; its text is a line to write in, then the email forwarded under
// the line that says so, its head a line each, its text quoted, and nothing of it read as HTML.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { forwardedHtml, forwardSubject } from '../../web/pages/forwarded.ts';
import type { Forwarded } from '../../web/pages/forwarded.ts';

const SUBJECTS: [string, string, string][] = [
  ['a subject is said to forward', 'Invoice 2026-097', 'Fwd: Invoice 2026-097'],
  ['one that forwards already is left as it is', 'Fwd: Invoice', 'Fwd: Invoice'],
  ['whatever its case and its word', 'TR : Facture', 'TR : Facture'],
  ['as Outlook says it', 'FW: Invoice', 'FW: Invoice'],
  ['a reply is forwarded', 'Re: Invoice', 'Fwd: Re: Invoice'],
  ['no subject is a forward still', '', 'Fwd:'],
];

for (const [name, subject, said] of SUBJECTS) test(`the subject of a forward: ${name}`, () => assert.equal(forwardSubject(subject), said));

const WORDS = { line: 'Forwarded message', from: 'From:', date: 'Date:', subject: 'Subject:', to: 'To:', cc: 'Cc:' };

const EMAIL: Forwarded = {
  fromName: 'Dana Wills',
  fromAddr: 'dana@w.example',
  when: '3 March 2026, 10:12',
  subject: 'Invoice <2026-097>',
  to: [{ name: '', address: 'hello@us.example' }],
  cc: [],
  bodyText: 'Hello,\nhere it is.\n\n<b>Dana</b> & co',
};

test('a forward opens on a line to write in, then the head of the email forwarded, a line each, and what is not known is not said', () => {
  const html = forwardedHtml(EMAIL, WORDS);
  assert.ok(html.startsWith('<p><br></p><p>---------- Forwarded message ----------<br>From: Dana Wills &lt;dana@w.example&gt;<br>Date: 3 March 2026, 10:12<br>'));
  assert.ok(html.includes('<br>Subject: Invoice &lt;2026-097&gt;<br>To: hello@us.example</p>'));
  assert.ok(!html.includes('Cc:'));
});

test('the text of the email forwarded is quoted, its paragraphs apart, and nothing of it is read as HTML', () =>
  assert.ok(forwardedHtml(EMAIL, WORDS).endsWith('<blockquote><p>Hello,<br>here it is.</p><p>&lt;b&gt;Dana&lt;/b&gt; &amp; co</p></blockquote>')));

test('an email whose text was erased is forwarded with its head alone', () => assert.ok(forwardedHtml({ ...EMAIL, bodyText: '' }, WORDS).endsWith('To: hello@us.example</p>')));
