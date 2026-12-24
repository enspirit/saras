// Pure: the headers of an email, of those saras keeps, as a mail client that shows the source names them: who, about what, when, the
// messages it answers, and the few that tell automated mail, which the rules read (decisions 0090, 0134). Who got a blind copy is not told.
import type { Address, EmailRow, MailHeaders } from '../../model/email.ts';
import type { HeaderKept } from '../../../../shared/rules-of-email.ts';

const written = ({ name, address }: Address): string => (name && name !== address ? `${name} <${address}>` : address);
const all = (json: string): string => (JSON.parse(json || '[]') as Address[]).map(written).join(', ');

/** What a mailbox read by its servers has saras keep of a List-* header: that it was there, and not what it said. */
const ONLY_THERE = 'yes';

type Kept = Pick<EmailRow, 'from_name' | 'from_addr' | 'reply_to' | 'to_json' | 'cc_json' | 'subject' | 'date' | 'message_id' | 'in_reply_to' | 'refs' | 'headers_json'>;

/** The headers kept of an email, those it had, in the order they are read. */
export function headersKept(row: Kept): HeaderKept[] {
  const { listUnsubscribe, listId, precedence, autoSubmitted }: MailHeaders = JSON.parse(row.headers_json || '{}');
  const said: [string, string | null | undefined][] = [
    ['From', written({ name: row.from_name, address: row.from_addr })], ['Reply-To', row.reply_to], ['To', all(row.to_json)], ['Cc', all(row.cc_json)],
    ['Subject', row.subject], ['Date', row.date.toUTCString()], ['Message-ID', row.message_id], ['In-Reply-To', row.in_reply_to], ['References', row.refs],
    ['List-Unsubscribe', listUnsubscribe], ['List-Id', listId], ['Precedence', precedence], ['Auto-Submitted', autoSubmitted],
  ];
  return said.flatMap(([name, value]) => (value ? [{ name, value: name.startsWith('List-') && value === ONLY_THERE ? null : value }] : []));
}
