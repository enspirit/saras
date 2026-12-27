// The molecules, each in the situations the application puts it in.

import { t } from '../i18n.ts';
import { messagesCard } from './messages.ts';
import { controlsCard } from './controls.ts';
import { editorLabels, proposedEditor, sampleRecipients, showNotice } from './samples.ts';
import { threadsCard } from './threads.ts';
import { Badge } from '../ui/atoms/badge.ts';
import { Button, ButtonLink } from '../ui/atoms/button.ts';
import { Checkbox, Input, Toggle } from '../ui/atoms/input.ts';
import { Spacer } from '../ui/atoms/spacer.ts';
import { Heading, Prose, RichText, Strong, Text } from '../ui/atoms/text.ts';
import { ValueChip } from '../ui/atoms/value-chip.ts';
import type { Child } from '../ui/dom.ts';
import { Callout } from '../ui/molecules/callout.ts';
import { Card, CardSection } from '../ui/molecules/card.ts';
import { Choices } from '../ui/molecules/choices.ts';
import { confirmDialog, promptDialog } from '../ui/molecules/dialog.ts';
import { EmptyState } from '../ui/molecules/empty-state.ts';
import { Features } from '../ui/molecules/features.ts';
import { HelpButton } from '../ui/molecules/help-button.ts';
import { PageHeader } from '../ui/molecules/page-header.ts';
import { Block, CheckField, Field } from '../ui/molecules/field.ts';
import { Actions, Form, FormRow, FormSection } from '../ui/molecules/form.ts';
import { Message, MessageViews } from '../ui/molecules/message.ts';
import { partsOfText } from '../../shared/text-parts.ts';
import { MessageText } from '../ui/molecules/message-text.ts';
import { NavItem } from '../ui/molecules/nav-item.ts';
import { Person } from '../ui/molecules/person.ts';
import { RecipientField } from '../ui/molecules/recipient-field.ts';
import { RichEditor } from '../ui/molecules/rich-editor.ts';
import { Sortable } from '../ui/molecules/sortable.ts';
import { Stats } from '../ui/molecules/stat.ts';
import { Steps } from '../ui/molecules/steps.ts';
import { Table } from '../ui/molecules/table.ts';
import { Tabs } from '../ui/molecules/tabs.ts';
import { NavTip } from '../ui/molecules/nav-tip.ts';
import { createNoticeCard } from '../ui/molecules/notice-card.ts';

const formsCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.forms') },
    Form(
      FormRow(Field(t('styleguide.withHint'), Input(), { hint: t('styleguide.hint') }), Field(t('styleguide.narrow'), Input({ type: 'number', value: 993 }), { size: 'narrow' }), CheckField(t('styleguide.checkbox'), Checkbox({ checked: true }), { size: 'narrow' })),
      FormSection(t('styleguide.formSection'), CheckField(t('styleguide.checkbox'), Checkbox(), { hint: t('styleguide.hint') })),
      FormSection(t('styleguide.formSectionNext'), CheckField(t('styleguide.toggle'), Toggle({ checked: true }), { hint: t('styleguide.hint') })),
      Actions(Button(t('styleguide.confirm'), { variant: 'primary', onClick: () => showNotice(t('styleguide.toast')) }), Button(t('styleguide.error'), { onClick: () => showNotice(t('styleguide.toastError'), true) }), Spacer(), Button(t('styleguide.atEnd'))),
    ),
  );

const cardCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.card'), badges: [Badge(t('styleguide.withBadge'), 'neutral'), Badge(t('mailboxes.ours', { count: 3 }))] },
    Block(Text({ muted: true }, t('styleguide.cardText'))),
    CardSection(t('styleguide.cardSection'), Text({ small: true }, t('styleguide.cardSectionText'))),
  );

const dialogsCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.dialogs') },
    PageHeader({ title: t('styleguide.dialogHelp'), help: HelpButton({ title: t('rules.whichApplies'), text: t('rules.mostPrecise'), closeLabel: t('common.close') }) }),
    Actions(
      Button(t('styleguide.dialogConfirm'), { onClick: async () => showNotice(t('styleguide.dialogAnswer', { answer: String(await confirmDialog({ title: t('styleguide.dialogTitle'), text: t('styleguide.dialogText'), confirmLabel: t('composer.send'), cancelLabel: t('common.cancel') })) })) }),
      Button(t('styleguide.dialogDanger'), { variant: 'danger', onClick: async () => showNotice(t('styleguide.dialogAnswer', { answer: String(await confirmDialog({ title: t('styleguide.dialogDangerTitle'), text: t('styleguide.dialogDangerText'), confirmLabel: t('common.delete'), cancelLabel: t('common.cancel'), danger: true })) })) }),
      Button(t('styleguide.dialogPrompt'), { onClick: async () => showNotice(t('styleguide.dialogAnswer', { answer: String(await promptDialog({ title: t('editor.link'), label: t('editor.linkPrompt'), value: 'https://', confirmLabel: t('editor.linkInsert'), cancelLabel: t('common.cancel') })) })) }),
    ),
  );

const pagePartsCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.pageParts') },
    Block(Steps([t('mailboxes.step1'), t('mailboxes.step2'), t('mailboxes.step3')], 1)),
    Tabs([{ label: t('settings.you'), href: '#', current: true }, { label: t('organization.title'), href: '#' }, { label: t('settings.privacy'), href: '#' }]),
    Callout('ok', t('mailboxes.connectedShort', { email: 'claire@client.example' })),
    Callout('warn', [Strong(t('settings.yourPart')), ' ', t('settings.privacyLogging')]),
  );

const choicesCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.choices') },
    Choices({ legend: t('mailboxes.whose'), name: 'sample-whose', value: 'mine', options: [{ value: 'mine', title: t('mailboxes.mine'), hint: t('mailboxes.mineHint') }, { value: 'shared', title: t('mailboxes.sharedChoice'), hint: t('mailboxes.imapHint') }, { value: 'off', title: t('mailboxes.connectGoogle'), hint: t('styleguide.unavailableWhy'), disabled: true }] }).element,
    Choices({ legend: t('mailboxes.folders'), name: 'sample-folder', rows: true, value: 'a', options: [{ value: 'a', title: t('styleguide.firstOption') }, { value: 'b', title: t('styleguide.secondOption') }] }).element,
    Choices({ legend: t('settings.appearance'), name: 'sample-appearance', inline: true, value: 'system', options: [{ value: 'system', title: t('settings.appearanceSystem') }, { value: 'light', title: t('settings.appearanceLight') }, { value: 'dark', title: t('settings.appearanceDark') }] }).element,
  );

const tablesCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.tables') },
    Table({ columns: [t('members.member'), t('members.role'), t('members.joined')], actions: t('common.actions'), stacked: 'titled' }, [
      [Person({ name: 'Claire Martin', detail: 'claire@client.example', tags: [Badge(t('members.you'), 'neutral')] }), Badge(t('role.admin')), '22 Nov 2026', [Button(t('members.demote'), { variant: 'ghost', size: 'small' })]],
      [Person({ name: 'contact@client.example', detail: 'IMAP / SMTP', icon: 'users' }), Badge(t('role.user'), 'neutral'), '22 Nov 2026', [Button(t('members.promote'), { variant: 'ghost', size: 'small' }), Button(t('members.delete'), { variant: 'danger', size: 'small', icon: 'trash', iconOnly: true })]],
    ]),
  );

const statsCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.stats') },
    Stats([{ label: t('administration.kpis.organizations'), value: 12, detail: t('administration.kpis.organizationsNew', { count: 2 }) }, { label: t('administration.kpis.repliesSent'), value: 348 }]),
  );

const featuresCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.features') },
    Features([{ icon: 'lock', title: t('settings.guarantee.zdr'), text: t('settings.privacyZdr') }, { icon: 'key', title: t('settings.guarantee.encryption'), text: t('settings.privacyEncryption') }, { icon: 'check', title: t('settings.guarantee.validation'), text: t('settings.privacyValidation') }]),
  );

/** The addresses the style guide knows, which its line of recipients offers as they are typed: type "o" or "lind". */
const KNOWN = [
  { name: 'Olivia Lindqvist', address: 'olivia@lindqvist-design.example' },
  { name: 'Oskar Nyberg', address: 'oskar.nyberg@ostrava-logistics.example' },
  { name: '', address: 'orders@ostrava-logistics.example' },
];
const findKnown = async (typed: string): Promise<typeof KNOWN> => KNOWN.filter((a) => `${a.name} ${a.address}`.toLowerCase().includes(typed.toLowerCase()));

const recipientsCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.recipients') },
    RecipientField({ label: t('styleguide.to'), values: ['claire.martin@ostrava-logistics.example', 'paul.novak@ostrava-logistics.example'], removeLabel: (address) => t('styleguide.removeRecipient', { address }), suggest: findKnown }).element,
    CardSection(t('styleguide.recipientLines'), sampleRecipients()),
  );

const navigationCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.navigation') },
    NavItem({ href: '#', label: t('styleguide.navCurrent'), icon: 'mail', count: 4, current: true }),
    NavItem({ href: '#', label: t('styleguide.navEntry'), icon: 'archive', count: 12 }),
    Block(NavItem({ href: '#', label: t('styleguide.navNoCount') })),
    NavItem({ href: '#', label: t('boards.noValue'), tone: 'grey', absent: true, count: 3 }),
    Block(Sortable([t('styleguide.navCurrent'), t('styleguide.navEntry'), t('styleguide.navNoCount')].map((label) => ({ key: label, node: NavItem({ href: '#', label, icon: 'list' }) })), () => {})),
    Block(NavTip({ title: t('welcome.tipTitle'), text: t('welcome.tipText'), closeLabel: t('common.close'), onClose: () => {} }, ButtonLink(t('welcome.tipConfiguration'), { href: '#', size: 'small', icon: 'settings' }), Button(t('welcome.startOver'), { size: 'small', icon: 'undo' }))),
  );

/** The notice of a page, as it shows once a thread to sort is put away: its frame puts it at the foot of the page. */
const noticeCard = (): HTMLElement => {
  const bar = createNoticeCard(() => t('common.close'), { inPlace: true });
  bar.show({ icon: 'archive', said: t('styleguide.noticeSaid'), what: t('styleguide.noticeWhat'), action: { label: t('styleguide.noticeAction'), onClick: bar.hide } });
  return bar.element;
};

const emailsCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.emails') },
    Message(Prose(t('styleguide.sample.body'))),
    MessageViews([{ label: t('reading.asWritten'), show: () => Message(RichText(t('styleguide.sample.rich'))) }, { label: t('reading.asText'), show: () => MessageText(partsOfText(t('styleguide.sample.body')), t('reading.earlier')) }], { label: t('reading.imagesHeldShort'), explanation: t('reading.imagesHeld') }),
    EmptyState(t('styleguide.empty')),
    EmptyState(t('styleguide.empty'), { icon: 'mail', title: t('styleguide.emptyTitle'), action: Button(t('styleguide.emptyAction'), { icon: 'refresh-cw' }) }),
    CardSection(t('styleguide.noticeCard'), noticeCard()),
  );

const editorCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.editor') },
    Block(RichEditor({
      placeholder: t('composer.placeholder'),
      labels: editorLabels(),
    }).element),
    CardSection(t('styleguide.proposal'), Block(proposedEditor())),
    CardSection(t('styleguide.richText'), RichText(t('styleguide.sample.rich'))),
  );

export const moleculesSection = (): Child[] => [
  Heading(2, t('styleguide.molecules')),
  controlsCard(),
  formsCard(),
  cardCard(),
  dialogsCard(),
  pagePartsCard(),
  choicesCard(),
  tablesCard(),
  statsCard(),
  featuresCard(),
  recipientsCard(),
  navigationCard(),
  threadsCard(), messagesCard(), emailsCard(),
  editorCard(),
];
