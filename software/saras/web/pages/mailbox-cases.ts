// What becomes of the emails in the mailbox they came from (decision 0100): archived, deleted, each said by its cases, which the tab
// of a conversation that rests lists among its rules (rule-table.ts). A case is a state of the conversation: the steps it stands in,
// for how many days or hours at least, and the conditions of any rule. Under them, an administrator says whether what saras archived
// goes back to the inbox when its conversation meets no case any more. No case marks read: a member reading does (decision 0112).

import type { MailboxEffect, StepNamed } from '../../shared/rule.ts';
import { choosePuttingBack } from '../api/settings.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { isAdmin, me, refreshMe } from '../session.ts';
import { guard } from './actions.ts';
import type { LineStart } from './line-fields.ts';
import { Toggle } from '../ui/atoms/input.ts';
import type { Child } from '../ui/dom.ts';
import { CheckField } from '../ui/molecules/field.ts';

/** Where a new case stands, until its writer says: archived, where a conversation ends; deleted, in the last step. */
const STANDS_FIRST: Record<MailboxEffect, StepNamed[]> = { archive: ['closed', 'dropped'], delete: ['dropped'] };

/** What a new case starts from: its effect, where it stands, for every mailbox when an administrator writes it. */
export const newCase = (effect: MailboxEffect): LineStart => ({ pattern: null, gives: {}, on: 'in', effect, standingIn: STANDS_FIRST[effect], mailbox: isAdmin() ? null : undefined });

/** ChoosePuttingBack: an administrator's to say; the others read it. */
export function puttingBack(again: () => void): Child {
  const toggle = Toggle({ checked: me().organization.putsBack, disabled: !isAdmin() });
  toggle.addEventListener('change', guard(async () => {
    await run(choosePuttingBack, toggle.checked);
    await refreshMe();
    again();
  }));
  return CheckField(t('rules.putsBack'), toggle);
}
