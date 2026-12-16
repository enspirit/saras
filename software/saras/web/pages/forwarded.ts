// Pure: what a forward begins with (decision 0091). Its subject says it forwards, once; what it says is a line for the member to
// write above, then the email forwarded, under the line that says so: who wrote it, when, about what and to whom, then its text,
// quoted. Its text, and not its HTML: the editor of a reply keeps few elements, and what it keeps of a page is not the page.

import type { Address } from '../../shared/email.ts';

/** What a subject says before it when it already forwards an email: `Fwd:`, `Fw:`, `TR:`, whatever their case. */
const FORWARDS = /^\s*(fwd?|tr)\s*:/i;

/** The subject of a forward: the email's, after `Fwd:` unless it says it already. */
export const forwardSubject = (subject: string): string => (FORWARDS.test(subject) ? subject.trim() : `Fwd: ${subject.trim()}`.trim());

/** The words of the head of what is forwarded, in the language of who forwards it. */
export interface ForwardWords {
  line: string;
  from: string;
  date: string;
  subject: string;
  to: string;
  cc: string;
}

/** What is forwarded of an email: who wrote it, when (already said in words), about what, to whom, and its text. */
export interface Forwarded {
  fromName: string;
  fromAddr: string;
  when: string;
  subject: string;
  to: Address[];
  cc: Address[];
  bodyText: string;
}

const escaped = (text: string): string => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c as '&' | '<' | '>' | '"']);

/** A person as a head names them: `Name <address>`, or the address alone. */
const named = ({ name, address }: Address): string => (name && name !== address ? `${name} <${address}>` : address);

/** Lines of text as paragraphs: a blank line parts two, a line break stays one. */
const paragraphs = (text: string): string =>
  text.replace(/\r\n?/g, '\n').trim().split(/\n\s*\n/).map((part) => `<p>${part.split('\n').map(escaped).join('<br>')}</p>`).join('');

/** The head of what is forwarded, a line each: what is not known is not said. */
function headOf(e: Forwarded, words: ForwardWords): string {
  const lines: [string, string][] = [
    [words.from, named({ name: e.fromName, address: e.fromAddr })],
    [words.date, e.when],
    [words.subject, e.subject],
    [words.to, e.to.map(named).join(', ')],
    [words.cc, e.cc.map(named).join(', ')],
  ];
  return [`---------- ${words.line} ----------`, ...lines.filter(([, value]) => value).map(([label, value]) => `${label} ${value}`)].map(escaped).join('<br>');
}

/** What a forward says as it opens: an empty line to write in, then the email forwarded, its text quoted. */
export const forwardedHtml = (e: Forwarded, words: ForwardWords): string =>
  `<p><br></p><p>${headOf(e, words)}</p>${e.bodyText.trim() ? `<blockquote>${paragraphs(e.bodyText)}</blockquote>` : ''}`;
