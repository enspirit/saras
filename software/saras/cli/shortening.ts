// Pure: what the server tells, made short for an agent to read, since what it reads costs its context: labels rather than keys, and an
// email without the earlier ones it repeats. The server tells everybody the same; what is left out is this tool's to say.
import type { Attribute, ValueOfEmail } from '../shared/attribute.ts';
import type { Address, Attachment, EmailSummary, EmailWithItsReply, ThreadSummary } from '../shared/email.ts';
import { partsOfText } from '../shared/text-parts.ts';

/** What waits, or was last written, in answer to a conversation. */
export type Answer = 'draft' | 'leaving' | 'sent' | 'proposed';

/** A conversation as a line of the list. Its values are the label of each, by the name of its attribute. */
export interface Line {
  id: number;
  title: string;
  from: Address;
  date: string;
  lastIsOurs: boolean;
  emails: number;
  values: Record<string, string>;
  reply: Answer | null;
  excerpt: string;
}

export interface EmailRead {
  id: number;
  from: Address;
  to: Address[];
  cc: Address[];
  date: string;
  ours: boolean;
  text: string;
  /** Whether text was left out: earlier emails repeated under it, or what is past the length told. */
  shortened: boolean;
  files: Attachment[];
}

/** A conversation read whole, the oldest email first. */
export interface Conversation {
  id: number;
  title: string;
  values: Record<string, string>;
  reply: Answer | null;
  emails: EmailRead[];
}

/** The text told of one email, unless it is asked for whole. */
const TEXT_AT_MOST = 20_000;

/** The label of each value, by the name of its attribute; a value or an attribute the organisation has no more is not told, nor where the conversation stands. */
export function labelled(attributes: Pick<Attribute, 'key' | 'name' | 'values' | 'system'>[], given: Record<string, ValueOfEmail>): Record<string, string> {
  const pairs = attributes.filter(({ system }) => !system).map(({ key, name, values }) => [name, values.find((value) => value.key === given[key]?.value)?.label] as const);
  return Object.fromEntries(pairs.filter((pair): pair is readonly [string, string] => pair[1] !== undefined));
}

/** The key of the value named by its key, or by its label in any case; nothing when none is. */
export function valueNamed({ values }: Pick<Attribute, 'values'>, given: string): string | undefined {
  const said = given.trim().toLowerCase();
  return (values.find(({ key }) => key === given) ?? values.find(({ label }) => label.toLowerCase() === said))?.key;
}

export const lineOf = (thread: ThreadSummary, attributes: Attribute[]): Line => ({
  id: thread.id,
  title: thread.title ?? thread.subject,
  from: { name: thread.fromName, address: thread.fromAddr },
  date: thread.date,
  lastIsOurs: thread.lastIsOurs,
  emails: thread.messages,
  values: labelled(attributes, thread.attributes),
  // What a member wrote, before what was proposed.
  reply: thread.replyMode === 'draft' || thread.replyMode === 'leaving' ? thread.replyMode : thread.proposed ? 'proposed' : thread.replyMode,
  excerpt: thread.snippet.replace(/\s+/g, ' ').trim(),
});

/** The email a reply answers, of a conversation told the oldest first: the newest that is not ours; the newest, when all are. */
export const answered = <E extends Pick<EmailSummary, 'side'>>(emails: E[]): E => emails.findLast(({ side }) => side !== 'us') ?? emails.at(-1)!;

/** The text of an email less the earlier emails it ends with. The one that begins a conversation repeats none of it: what it holds, forwarded say, is what it says. */
export function textWithoutHistory(text: string, first: boolean): string {
  if (first) return text;
  const parts = partsOfText(text);
  let said = parts.length;
  while (said > 0 && parts[said - 1]!.kind === 'quoted') said -= 1;
  // Nothing but a quotation: it is what the email says.
  return said === 0 || said === parts.length ? text : parts.slice(0, said).map((part) => (part.kind === 'quoted' ? part.text.replace(/^/gm, '> ') : part.text)).join('\n\n');
}

function emailRead({ id, fromName, fromAddr, to, cc, date, side, bodyText, attachments }: EmailWithItsReply, first: boolean, whole: boolean): EmailRead {
  const text = whole ? bodyText : textWithoutHistory(bodyText, first).slice(0, TEXT_AT_MOST);
  return { id, from: { name: fromName, address: fromAddr }, to, cc, date, ours: side === 'us', text, shortened: text !== bodyText, files: attachments };
}

/** A conversation from its emails, the oldest first; `whole` keeps the earlier emails each repeats. */
export function conversationOf(id: number, title: string, emails: EmailWithItsReply[], attributes: Attribute[], whole: boolean): Conversation {
  const { reply, proposal } = answered(emails);
  const waits = reply && reply.mode !== 'sent' ? reply.mode : proposal ? 'proposed' : (reply?.mode ?? null);
  return { id, title, values: labelled(attributes, emails[0]!.attributes), reply: waits, emails: emails.map((email, index) => emailRead(email, index === 0, whole)) };
}
