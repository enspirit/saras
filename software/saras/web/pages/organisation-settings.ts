// Settings → Organisation (administrators): its name, resetting it, and deleting it. Its AI is in the tab
// beside; its workflow, and how emails are sorted, on the attribute "Stands in" (decision 0129).

import type { Profile } from '../../shared/member.ts';
import type { Organization } from '../../shared/organization.ts';
import { deleteOrganization } from '../api/access.ts';
import { changeOrganizationSettings, resetOrganization } from '../api/settings.ts';
import { t } from '../i18n.ts';
import { showPage } from '../navigation.ts';
import { SubmitForm, notify } from './actions.ts';
import { forgetAnswers } from './getting-started/answers.ts';
import { LeavingForm } from './leaving.ts';
import { boardsChanged, refreshAttributes, refreshMe } from '../session.ts';
import { Button } from '../ui/atoms/button.ts';
import { Input } from '../ui/atoms/input.ts';
import type { Child } from '../ui/dom.ts';
import { Card } from '../ui/molecules/card.ts';
import { Field } from '../ui/molecules/field.ts';
import { Actions } from '../ui/molecules/form.ts';
import { run } from '../operation.ts';

/** RenameOrganization. */
function organisationForm(org: Organization): HTMLFormElement {
  const name = Input({ required: true, value: org.name });
  const save = Button(t('common.save'), { variant: 'primary', type: 'submit' });
  return SubmitForm(save, '…', async () => {
    await run(changeOrganizationSettings, { name: name.value });
    notify(t('settings.saved'));
    showPage();
  }, Field(t('organization.name'), name), Actions(save));
}

/** DeleteOrganization, behind its name typed as it is, the password and a confirmation. */
const deleteOrganisationForm = (org: Organization): Child => LeavingForm({
  text: t('organization.deleteText'),
  label: t('organization.delete'),
  confirm: t('organization.confirmDelete', { organization: org.name }),
  done: t('organization.deleted'),
  leave: (password, name) => run(deleteOrganization, password, name),
  nameLabel: t('organization.deleteName'),
});

/** Getting started again: what was answered is forgotten with what the menu held of the organisation, and the question is asked. */
const askAgain = async (): Promise<void> => {
  forgetAnswers();
  boardsChanged();
  await Promise.all([refreshMe(), refreshAttributes()]);
  location.hash = '#/welcome/bother';
};

/** ResetOrganization, behind what its deletion asks, then getting started again (decision 0141). */
const resetOrganisationForm = (org: Organization): Child => LeavingForm({
  text: t('organization.resetText'),
  label: t('organization.reset'),
  confirm: t('organization.confirmReset', { organization: org.name }),
  done: t('organization.wasReset'),
  leave: (password, name) => run(resetOrganization, password, name),
  nameLabel: t('organization.deleteName'),
  then: askAgain,
});

/** The organisation's own settings, for its administrators. */
export const organisationSettings = (who: Profile): Child => [
  Card({ title: t('organization.generalTitle'), form: true }, organisationForm(who.organization)),
  Card({ title: t('organization.resetTitle'), form: true, danger: true }, resetOrganisationForm(who.organization)),
  Card({ title: t('organization.deleteTitle'), form: true, danger: true }, deleteOrganisationForm(who.organization)),
];
