// On the page of the prompts: when the AI writes a proposal.

import type { Organization } from '../../shared/organization.ts';
import { WRITING } from '../../shared/organization.ts';
import { changeOrganizationSettings } from '../api/settings.ts';
import { t } from '../i18n.ts';
import { showPage } from '../navigation.ts';
import { SubmitForm, notify } from './actions.ts';
import { Button } from '../ui/atoms/button.ts';
import { Card } from '../ui/molecules/card.ts';
import { Choices } from '../ui/molecules/choices.ts';
import { Actions } from '../ui/molecules/form.ts';
import { run } from '../operation.ts';

/** Each way of writing, and what it means for what the AI is sent: `title` and `hint` are translation keys. */
const WAYS = {
  never: { title: 'welcome.writingNever', hint: 'prompts.writingNeverHint' },
  none: { title: 'welcome.writingNone', hint: 'prompts.writingNoneHint' },
  fetch: { title: 'welcome.writingFetch', hint: 'prompts.writingFetchHint' },
};

/** ChooseWriting. */
function writingForm(org: Organization): HTMLFormElement {
  const writing = Choices({ legend: t('prompts.writingLegend'), name: 'writing', value: org.writing, options: WRITING.map((value) => ({ value, title: t(WAYS[value].title), hint: t(WAYS[value].hint) })) });
  const save = Button(t('common.save'), { variant: 'primary', type: 'submit' });
  return SubmitForm(save, '…', async () => {
    await run(changeOrganizationSettings, { writing: writing.value() });
    notify(t('settings.saved'));
    showPage();
  }, writing.element, Actions(save));
}

/** When the AI writes. */
export const promptUse = (org: Organization): HTMLElement => Card({}, writingForm(org));
