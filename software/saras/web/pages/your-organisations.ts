// Settings → Your organisations: those one is a member of, choosing the one worked in,
// starting another, and leaving the one worked in.

import type { OrganizationOfMine, Profile, WhatVisitorsAreTold } from '../../shared/member.ts';
import { chooseOrganization, leaveOrganization, startOrganization } from '../api/access.ts';
import { t } from '../i18n.ts';
import { start } from '../navigation.ts';
import { ActionButton, SubmitForm, notify } from './actions.ts';
import { LeavingForm } from './leaving.ts';
import { roleLabel } from './people.ts';
import { Badge } from '../ui/atoms/badge.ts';
import { Button } from '../ui/atoms/button.ts';
import { Input } from '../ui/atoms/input.ts';
import { Strong, Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Card } from '../ui/molecules/card.ts';
import { Block, Field } from '../ui/molecules/field.ts';
import { Actions } from '../ui/molecules/form.ts';
import { Table } from '../ui/molecules/table.ts';
import { run } from '../operation.ts';

/** The application starts over in another organisation: its boxes, its boards and what the person may do there. */
async function startIn(hash: string, said: string): Promise<void> {
  location.hash = hash;
  notify(said);
  await start();
}

/** ChooseOrganization. */
const workHere = (one: OrganizationOfMine): HTMLButtonElement => ActionButton(t('organization.workHere'), '…', async () => {
  await run(chooseOrganization, one.id);
  await startIn('#/', t('organization.nowIn', { organization: one.name }));
}, { size: 'small' });

const organisationRow = (who: Profile, one: OrganizationOfMine): Child[] => [
  Strong(one.name),
  Badge(roleLabel(one.role), one.role === 'admin' ? 'accent' : 'neutral'),
  one.id === who.organization.id ? Badge(t('organization.here'), 'neutral') : workHere(one),
];

/** StartOrganization: its name, and the person works in it at once. */
function startForm(): HTMLFormElement {
  const name = Input({ required: true, autocomplete: 'organization' });
  const submit = Button(t('organization.start'), { type: 'submit' });
  return SubmitForm(submit, '…', async () => {
    await run(startOrganization, name.value);
    await startIn('#/mailboxes', t('organization.started', { organization: name.value.trim() }));
  }, Block(Text({ muted: true }, t('organization.startText'))), Field(t('organization.name'), name), Actions(submit));
}

/** LeaveOrganization, behind the password and a confirmation: the application then starts in another of the person's organisations. */
const leaveForm = (who: Profile): Child => LeavingForm({
  text: t('organization.leaveText'),
  label: t('organization.leave'),
  confirm: t('organization.confirmLeave', { organization: who.organization.name }),
  done: t('organization.left'),
  leave: (password) => run(leaveOrganization, password),
});

/** One's organisations. Another is started where the installation lets one be, and one is left by who is a member of several. */
export const yourOrganisations = (who: Profile, info: WhatVisitorsAreTold): Child => [
  Card({ title: t('organization.yours'), form: true }, Block(Text({ muted: true }, t('organization.yoursText'))),
    Table({ columns: [t('organization.title'), t('members.role')], actions: t('common.actions'), stacked: 'titled' }, who.organizations.map((one) => organisationRow(who, one)))),
  info.allowSignup && Card({ title: t('organization.startTitle'), form: true }, startForm()),
  who.organizations.length > 1 && Card({ title: t('organization.leaveTitle', { organization: who.organization.name }), form: true, danger: true }, leaveForm(who)),
];
