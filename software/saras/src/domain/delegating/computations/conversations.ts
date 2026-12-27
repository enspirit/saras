// Pure: a conversation as an AI agent is told it: short, in labels rather than keys, and without what an email repeats of the ones before.
import type { Attribute, ValueOfEmail } from '../../../../shared/attribute.ts';
import type { DelegatedConversation, DelegatedEmail, DelegatedReply } from '../../../../shared/board-key.ts';
import type { ThreadSummary } from '../../../../shared/email.ts';
import { partsOfText } from '../../../../shared/text-parts.ts';
import type { EmailRow } from '../../model/email.ts';

/** The text told of one email, unless it is asked for whole. */
export const TEXT_AT_MOST = 20_000;

/** The label of each value, by the name of its attribute; a value or an attribute the organisation has no more is not told. */
export function labelled(attributes: Pick<Attribute, 'key' | 'name' | 'values'>[], given: Record<string, ValueOfEmail>): Record<string, string> {
  const pairs = attributes.map(({ key, name, values }) => [name, values.find((value) => value.key === given[key]?.value)?.label] as const);
  return Object.fromEntries(pairs.filter((pair): pair is readonly [string, string] => pair[1] !== undefined));
}

/** What waits in answer to a conversation, or was last written: what a member wrote, before what the AI proposed. */
const replyOf = ({ replyMode, proposed }: Pick<ThreadSummary, 'replyMode' | 'proposed'>): DelegatedReply | null =>
  replyMode === 'draft' || replyMode === 'leaving' ? replyMode : proposed ? 'proposed' : replyMode;

export const conversationTold = (thread: ThreadSummary, attributes: Attribute[]): DelegatedConversation => ({
  id: thread.id,
  title: thread.title ?? thread.subject,
  from: { name: thread.fromName, address: thread.fromAddr },
  date: thread.date,
  lastIsOurs: thread.lastIsOurs,
  emails: thread.messages,
  step: thread.status,
  values: labelled(attributes, thread.attributes as Record<string, ValueOfEmail>),
  reply: replyOf(thread),
  excerpt: thread.snippet.replace(/\s+/g, ' ').trim(),
});

/** The text of an email less the earlier emails it ends with. The one that begins a conversation repeats none of it: what it holds, forwarded say, is what it says. */
export function textWithoutHistory(text: string, first: boolean): string {
  if (first) return text;
  const parts = partsOfText(text);
  let said = parts.length;
  while (said > 0 && parts[said - 1]!.kind === 'quoted') said -= 1;
  // Nothing but a quotation: it is what the email says.
  return said === 0 || said === parts.length ? text : parts.slice(0, said).map((part) => (part.kind === 'quoted' ? part.text.replace(/^/gm, '> ') : part.text)).join('\n\n');
}

type Read = Pick<EmailRow, 'id' | 'from_name' | 'from_addr' | 'to_json' | 'cc_json' | 'date' | 'body_text' | 'attachments_json'> & { ours: boolean };

export function emailTold(row: Read, first: boolean, whole: boolean): DelegatedEmail {
  const text = whole ? row.body_text : textWithoutHistory(row.body_text, first).slice(0, TEXT_AT_MOST);
  return {
    id: row.id,
    from: { name: row.from_name, address: row.from_addr },
    to: JSON.parse(row.to_json),
    cc: JSON.parse(row.cc_json),
    date: row.date.toISOString(),
    ours: row.ours,
    text,
    shortened: text !== row.body_text,
    files: JSON.parse(row.attachments_json || '[]'),
  };
}
