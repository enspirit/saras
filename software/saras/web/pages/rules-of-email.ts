// Which rule sorted a conversation (decision 0156): "By a rule" opens it, said as the page of the rules says it, when, only if,
// then, with whether it was changed since, the way to change it, and, folded, the headers of the email that started the conversation.

import type { Mailbox } from '../../shared/mailbox.ts';
import type { SortingLine } from '../../shared/rule.ts';
import type { HeaderKept, RuleOfEmail, RulesOfEmail } from '../../shared/rules-of-email.ts';
import { readMailboxes } from '../api/mailboxes.ts';
import { readRulesOfEmail } from '../api/rules.ts';
import { t } from '../i18n.ts';
import { guard } from './actions.ts';
import { lineDialog } from './line-dialog.ts';
import { heldFor } from './line-said.ts';
import type { Done } from './reading.ts';
import { onlyIf, then, titleOf, when } from './rule-table.ts';
import { Muted, Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Disclosure } from '../ui/molecules/disclosure.ts';
import { infoDialog } from '../ui/molecules/dialog.ts';
import { Facts } from '../ui/molecules/facts.ts';

/** When a rule answers: a conversation that starts; someone who writes in one, and where it stands; or where one rests, and for how long. */
const answers = (line: SortingLine): Child => (line.on === 'start' ? t('rules.onStart') : [line.on === 'write' && Text({}, t('rules.onWrite')), when(line)]);

/** Only if: the words of the subject on a line of their own, named, and what else it asks above; every conversation, where it asks nothing. */
const asks = (line: SortingLine): [string, Child][] => {
  const rest = { ...line, subject: null };
  const more = [line.pattern, line.sentTo, line.having].some((asked) => asked !== null) || line.newsletter || line.machine || line.person || line.files;
  return [...(more || line.subject === null ? [[t('rules.onlyIf'), onlyIf(rest)] as [string, Child]] : []), ...(line.subject === null ? [] : [[t('rules.subject'), line.subject] as [string, Child]])];
};

/** A rule, line by line, under that it was changed since, when it was. */
const ruleSaid = (mailboxes: Mailbox[]) => ({ line, known }: RuleOfEmail): Child => [
  known === 'changed' && Text({ muted: true, small: true }, t('rules.changedSince')),
  Facts([
    [t('rules.when'), answers(line)], ...asks(line), [t('rules.mailbox'), heldFor(line, mailboxes)],
    [t('rules.then'), then(line)], [t('rules.by'), line.by ?? Muted(t('rules.byNobody'))],
  ]),
];

/** The headers as the email had them; one kept only as there says so. */
const headersSaid = (headers: HeaderKept[]): Child => Disclosure(t('rules.headersOf'), Facts(headers.map(({ name, value }) => [name, value ?? Muted(t('rules.headerThere'))])));

/** What the dialog says: each rule, that one can be named no more, then the headers. */
const said = ({ rules, unknown, headers }: RulesOfEmail, mailboxes: Mailbox[]): Child => [
  rules.map(ruleSaid(mailboxes)),
  unknown && Text({ muted: true }, t('rules.notKnown', { others: rules.length ? 'yes' : 'no' })),
  headersSaid(headers),
];

/** What the dialog leads to: the page of the rules, and the dialog of each rule the member manages, named when there are several. */
const leadsTo = ({ rules }: RulesOfEmail, done: Done): { label: string; onClick: () => void }[] => [
  { label: t('rules.seeRules'), onClick: () => void (location.hash = '#/rules') },
  ...rules.filter(({ line }) => line.canManage).map(({ line }) => ({ label: rules.length > 1 ? titleOf(line) : t('common.edit'), onClick: guard(() => lineDialog(line, line, titleOf(line), done)) })),
];

/** The dialog of the rules that sorted the conversation of an email. */
export async function rulesDialog(emailId: number, done: Done): Promise<void> {
  const [sorted, mailboxes] = await Promise.all([readRulesOfEmail(emailId), readMailboxes()]);
  await infoDialog({ title: t('rules.whichTitle', { count: sorted.rules.length || 1 }), text: said(sorted, mailboxes), closeLabel: t('common.close'), leadsTo: leadsTo(sorted, done), wide: true });
}
