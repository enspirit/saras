// The help of the page of the rules: which rule applies where a conversation matches several, as the server ranks them
// (domain/rules/computations/precedence.ts), and, of a conversation that rests, that the cases of the mailbox each act.
import type { RuleMoment } from '../../shared/rule.ts';
import { t } from '../i18n.ts';
import { List, Text } from '../ui/atoms/text.ts';
import { HelpButton } from '../ui/molecules/help-button.ts';

/** What makes a rule more precise than another, what counts most first; only a conversation that starts is asked for a file. */
const counts = (moment: RuleMoment): string[] =>
  [t('rules.countsWho'), t('rules.countsSentTo'), t('rules.countsSubject'), t('rules.newsletters'), t('rules.machine'), t('rules.person'), ...(moment === 'starts' ? [t('rules.files')] : []), t('rules.countsMailbox')];

export const whichRuleApplies = (moment: RuleMoment): HTMLButtonElement => HelpButton({
  title: t('rules.whichApplies'),
  text: [Text({}, t('rules.mostPrecise')), List(counts(moment), { ordered: true }), Text({}, t('rules.listedInOrder')), moment === 'rests' && Text({}, t('rules.casesAct'))],
  closeLabel: t('common.close'),
});
