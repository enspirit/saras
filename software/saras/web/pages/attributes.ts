// The attributes of the organisation's emails (administrators): what each is, and its values.

import type { Attribute } from '../../shared/attribute.ts';
import { readAttributes } from '../api/attributes.ts';
import { t } from '../i18n.ts';
import { guard } from './actions.ts';
import { attributeName } from './attribute-names.ts';
import { chipOf } from './attribute-values.ts';
import { shell, toConfiguration } from './shell.ts';
import { Badge } from '../ui/atoms/badge.ts';
import { Button, ButtonLink } from '../ui/atoms/button.ts';
import { Muted, Strong } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { ValueList } from '../ui/molecules/attribute-bar.ts';
import { PageHeader } from '../ui/molecules/page-header.ts';
import { Table } from '../ui/molecules/table.ts';
import { Page } from '../ui/organisms/page.ts';

const valuesOf = (attribute: Attribute): Child => (attribute.kind === 'member' ? Muted(t('attributes.kindMember')) : ValueList(attribute.values.map((value) => chipOf(attribute, value))));

/** One attribute: its name, its values, and the way to its form. */
const attributeRow = (attribute: Attribute): Child[] => [
  [Strong(attributeName(attribute)), ' ', attribute.system && Badge(t('attributes.preconfigured'), 'neutral')],
  valuesOf(attribute),
  Button(t('common.edit'), { variant: 'ghost', size: 'small', icon: 'pencil', iconOnly: true, onClick: () => (location.hash = `#/attributes/edit/${attribute.key}`) }),
];

export const attributesPage = guard(async () => {
  const attributes = await readAttributes();
  shell(Page(
    PageHeader({ title: t('attributes.title'), intro: t('attributes.intro'), back: toConfiguration() }, ButtonLink(t('welcome.setUpAgain'), { href: '#/welcome/bother', icon: 'undo' }), ButtonLink(t('attributes.new'), { href: '#/attributes/new', variant: 'primary' })),
    Table({ columns: [t('attributes.name'), t('attributes.values')], actions: t('common.actions'), stacked: 'titled' }, attributes.map(attributeRow)),
  ));
});
